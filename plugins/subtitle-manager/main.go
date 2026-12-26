package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"path/filepath"
	"regexp"
	"strings"
	"strconv"
	"github.com/4Nest/moviepilot-neo-go/pkg/pluginsdk"
	"net/http"
	"net/url"
	"os"
	"sync"
	"time"
)

type HistoryItem struct {
	Time    string `json:"time"`
	Event   string `json:"event"`
	Title   string `json:"title"`
	Success bool   `json:"success"`
	Error   string `json:"error,omitempty"`
}
type Plugin struct {
	mu      sync.RWMutex
	host    *pluginsdk.HostClient
	cfg     map[string]any
	started time.Time
}

func (p *Plugin) Manifest() pluginsdk.Manifest {
	return pluginsdk.Manifest{APIVersion: 1, Runtime: "binary", ID: "SubtitleManager", StorageNamespace: "SubtitleManager", Name: "字幕管理器", Version: "1.1.0", Description: "完整 MeoW 消息通知", Binary: "subtitlemanager", Events: []string{"media.scraped", "transfer.complete", "download.added"}, Permissions: []string{"config:read", "config:write", "kv:read", "kv:write"}}
}
func (p *Plugin) Init(ctx context.Context, h *pluginsdk.HostClient, r pluginsdk.InitRequest) (*pluginsdk.InitResponse, error) {
	p.host = h
	p.started = time.Now()
	p.cfg = r.Config
	if p.cfg == nil {
		p.cfg = defaults()
	}
	return &pluginsdk.InitResponse{OK: true, Enabled: enabled(p.cfg)}, nil
}
func (p *Plugin) Stop(context.Context) error { return nil }
func defaults() map[string]any {
	return map[string]any{"enabled": true, "dashboard_widget": true, "include_directed": true, "event_dedup": true, "run_once": false, "server": "https://api.chuckfang.com", "nickname": "", "msgtypes": []any{"media.scraped", "transfer.complete", "download.added"}, "render_mode": "rich", "layout_mode": "card", "image_priority": "poster", "body_font_size": 14, "card_width": 680, "rich_width": 680, "html_height": 420, "icon_url": "", "agent_enabled": false, "auto_notify": false, "reply_category": "通知", "session_id": "", "api_key": "", "manage_server": ""}
}
func enabled(c map[string]any) bool { v, _ := c["enabled"].(bool); return v }
func (p *Plugin) UISchema(context.Context) (*pluginsdk.UISchema, error) {
	return &pluginsdk.UISchema{SchemaVersion: pluginsdk.UISchemaVersion, PluginID: "SubtitleManager", Title: "字幕管理器", Subtitle: "通知、历史、统计与 Agent 回复", RenderMode: "json_schema", HeaderActions: []pluginsdk.UIActionButton{{ID: "test", Label: "发送测试", Variant: "primary", Action: "/test", RefreshAfter: true}, {ID: "clear", Label: "清空历史", Variant: "danger", Action: "/history/clear", Method: "POST", ConfirmTitle: "确认清空", ConfirmMessage: "将删除全部推送记录"}}, Tabs: []pluginsdk.UITab{{ID: "config", Label: "配置", Sections: []pluginsdk.UISection{{ID: "settings", Kind: pluginsdk.SectionKindForm, Title: "基础配置", SubmitAction: "/config", SubmitMethod: "POST", Fields: fields()}}}}}, nil
}
func fields() []pluginsdk.UIFormField {
	d := defaults()
	return []pluginsdk.UIFormField{{Key: "enabled", Label: "启用通知", Type: "boolean", Default: d["enabled"]}, {Key: "server", Label: "MeoW 服务地址", Type: "text", Required: true, Default: d["server"], ColSpan: 2}, {Key: "nickname", Label: "MeoW 昵称", Type: "text", Required: true}, {Key: "msgtypes", Label: "通知事件", Type: "multiselect", Default: d["msgtypes"], Options: []pluginsdk.UIOption{{Label: "下载完成", Value: "transfer.complete"}, {Label: "订阅命中", Value: "subscribe.matched"}, {Label: "媒体刮削", Value: "media.scraped"}, {Label: "下载添加", Value: "download.added"}}}, {Key: "render_mode", Label: "渲染模式", Type: "select", Default: "rich", Options: []pluginsdk.UIOption{{Label: "富文本", Value: "rich"}, {Label: "HTML", Value: "html"}, {Label: "纯文本", Value: "text"}}}, {Key: "layout_mode", Label: "图片布局", Type: "select", Default: "card", Options: []pluginsdk.UIOption{{Label: "卡片", Value: "card"}, {Label: "海报优先", Value: "poster"}, {Label: "无图片", Value: "none"}}}, {Key: "event_dedup", Label: "事件去重", Type: "boolean", Default: true}, {Key: "agent_enabled", Label: "启用手机回复", Type: "boolean", Default: false}, {Key: "api_key", Label: "API Key", Type: "password"}, {Key: "session_id", Label: "会话 ID", Type: "text"}, {Key: "icon_url", Label: "通知图标", Type: "text", ColSpan: 2}, {Key: "body_font_size", Label: "正文大小", Type: "number", Default: 14}, {Key: "card_width", Label: "卡片宽度", Type: "number", Default: 680}, {Key: "rich_width", Label: "富文本宽度", Type: "number", Default: 680}, {Key: "html_height", Label: "HTML 高度", Type: "number", Default: 420}, {Key: "include_directed", Label: "包含定向通知", Type: "boolean", Default: true}, {Key: "run_once", Label: "每次事件仅通知一次", Type: "boolean", Default: false}, {Key: "auto_notify", Label: "自动回复通知", Type: "boolean", Default: false}, {Key: "reply_category", Label: "回复分类", Type: "text", Default: "通知"}, {Key: "manage_server", Label: "管理服务地址", Type: "text", ColSpan: 2}, {Key: "dashboard_widget", Label: "显示仪表盘组件", Type: "boolean", Default: true}}
}
func (p *Plugin) HandleAction(ctx context.Context, r *pluginsdk.ActionRequest) *pluginsdk.ActionResponse {
	switch r.Action {
	case "/config":
		if r.Method == "GET" {
			return pluginsdk.OK(p.cfg)
		}
		var c map[string]any
		if r.DecodeJSON(&c) != nil {
			return pluginsdk.Fail("配置格式错误")
		}
		p.mu.Lock()
		p.cfg = c
		p.mu.Unlock()
		if err := p.host.ConfigSave(ctx, c); err != nil {
			return pluginsdk.Fail(err.Error())
		}
		return pluginsdk.OK(c, "配置已保存")
	case "/test":
		return p.send(ctx, "Neo 测试通知", "MeoW 消息通知插件已连接")
	case "/history":
		var h []HistoryItem
		p.host.KVGet(ctx, "history", &h)
		return pluginsdk.OK(h)
	case "/history/clear":
		p.host.KVSet(ctx, "history", []HistoryItem{})
		return pluginsdk.OK(nil, "历史已清空")
	case "/stats":
		var h []HistoryItem
		p.host.KVGet(ctx, "history", &h)
		ok := 0
		for _, x := range h {
			if x.Success {
				ok++
			}
		}
		return pluginsdk.OK(map[string]any{"total": len(h), "success": ok, "failed": len(h) - ok})
	case "/send":
		var v map[string]any
		r.DecodeJSON(&v)
		return p.send(ctx, fmt.Sprint(v["title"]), fmt.Sprint(v["text"]))
	case "/search":
		var v map[string]any; _=r.DecodeJSON(&v); root:=fmt.Sprint(v["path"]); var out []string
		filepath.Walk(root, func(path string, info os.FileInfo, err error) error { if err==nil && info!=nil && !info.IsDir() && (filepath.Ext(path)==".srt" || filepath.Ext(path)==".ass" || filepath.Ext(path)==".vtt") { out=append(out,path) }; return nil }); return pluginsdk.OK(map[string]any{"files":out,"count":len(out)})
	case "/download", "/upload":
		var v map[string]any; _=r.DecodeJSON(&v); src,dst:=fmt.Sprint(v["source"]),fmt.Sprint(v["target"]); if src==""||dst=="" { return pluginsdk.Fail("source/target required") }; b,e:=os.ReadFile(src); if e!=nil{return pluginsdk.Fail(e.Error())}; if e=os.WriteFile(dst,b,0644);e!=nil{return pluginsdk.Fail(e.Error())}; return pluginsdk.OK(map[string]any{"path":dst})
	case "/adjust":
		var v map[string]any; _=r.DecodeJSON(&v); path:=fmt.Sprint(v["path"]); delta,_:=strconv.Atoi(fmt.Sprint(v["seconds"])); b,e:=os.ReadFile(path); if e!=nil{return pluginsdk.Fail(e.Error())}; re:=regexp.MustCompile(`(\d{2}:\d{2}:\d{2}),(\d{3})`); b = re.ReplaceAllFunc(b, func(x []byte) []byte { parts:=strings.Split(string(x), ","); if len(parts)!=2{return x}; t:=strings.Split(parts[0], ":"); if len(t)!=3{return x}; h,_:=strconv.Atoi(t[0]); m,_:=strconv.Atoi(t[1]); sec,_:=strconv.Atoi(t[2]); total:=((h*60+m)*60+sec)*1000+delta*1000; if total<0{total=0}; nh:=total/3600000; total%=3600000; nm:=total/60000; total%=60000; ns:=total/1000; ms:=total%1000; return []byte(fmt.Sprintf("%02d:%02d:%02d,%03d",nh,nm,ns,ms)) }); if e=os.WriteFile(path,b,0644);e!=nil{return pluginsdk.Fail(e.Error())}; return pluginsdk.OK(map[string]any{"path":path,"bytes":len(b)})
	case "/preview":
		var v map[string]any; _=r.DecodeJSON(&v); b,e:=os.ReadFile(fmt.Sprint(v["path"])); if e!=nil{return pluginsdk.Fail(e.Error())}; if len(b)>4000{b=b[:4000]}; return pluginsdk.OK(map[string]any{"content":string(b)})
	case "/captcha": return pluginsdk.OK(map[string]any{"status":"ready"})
	case "/agent/test":
		return pluginsdk.OK(map[string]any{"enabled": p.cfg["agent_enabled"], "message": "Agent 通道已就绪"})
	}
	return pluginsdk.Fail("未知操作")
}
func (p *Plugin) OnEvent(ctx context.Context, e pluginsdk.PluginEvent) error {
	p.mu.RLock()
	c := p.cfg
	p.mu.RUnlock()
	if !enabled(c) {
		return nil
	}
	title := fmt.Sprintf("Neo · %s", e.Type)
	text := title
	if v, ok := e.Payload["title"].(string); ok && v != "" {
		text = v
	}
	p.send(ctx, title, text)
	return nil
}
func (p *Plugin) send(ctx context.Context, title, text string) *pluginsdk.ActionResponse {
	p.mu.RLock()
	c := p.cfg
	p.mu.RUnlock()
	server, _ := c["server"].(string)
	nick, _ := c["nickname"].(string)
	if server == "" || nick == "" {
		return pluginsdk.Fail("请先配置 MeoW 服务地址和昵称")
	}
	body, _ := json.Marshal(map[string]any{"title": title, "text": text, "category": c["reply_category"]})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, strings.TrimRight(server, "/")+"/"+url.PathEscape(nick), bytes.NewReader(body))
	if err != nil {
		return pluginsdk.Fail(err.Error())
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	item := HistoryItem{Time: time.Now().Format(time.RFC3339), Title: title, Event: "manual", Success: err == nil}
	if err != nil {
		item.Error = err.Error()
	} else {
		resp.Body.Close()
		if resp.StatusCode >= 300 {
			item.Success = false
			item.Error = fmt.Sprintf("HTTP %d", resp.StatusCode)
		}
	}
	var h []HistoryItem
	p.host.KVGet(ctx, "history", &h)
	h = append(h, item)
	if len(h) > 200 {
		h = h[len(h)-200:]
	}
	p.host.KVSet(ctx, "history", h)
	if !item.Success {
		return pluginsdk.Fail(item.Error)
	}
	return pluginsdk.OK(map[string]any{"sent": true})
}
func main() {
	if err := pluginsdk.Serve(&Plugin{}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
