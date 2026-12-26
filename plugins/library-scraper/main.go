package main

import (
	"bytes"
	"context"
	"encoding/xml"
	"fmt"
	"github.com/4Nest/moviepilot-neo-go/pkg/pluginsdk"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type Config struct {
	Enabled      bool   `json:"enabled"`
	OnlyOnce     bool   `json:"onlyonce"`
	Cron         string `json:"cron"`
	Mode         string `json:"mode"`
	ScraperPaths string `json:"scraper_paths"`
	ExcludePaths string `json:"exclude_paths"`
	ErrHosts     string `json:"err_hosts"`
}
type ScrapeItem struct {
	Path        string `json:"path"`
	Type        string `json:"type"`
	TargetType  string `json:"target_type"`
	MediaSource string `json:"media_source,omitempty"`
	MediaID     string `json:"media_id,omitempty"`
}
type Plugin struct {
	mu   sync.RWMutex
	host *pluginsdk.HostClient
	cfg  Config
}

func defaults() Config { return Config{Enabled: false, Cron: "0 0 */7 * *", Mode: ""} }
func (p *Plugin) Manifest() pluginsdk.Manifest {
	return pluginsdk.Manifest{APIVersion: 1, Runtime: "binary", ID: "LibraryScraper", StorageNamespace: "LibraryScraper", Name: "媒体库刮削", Version: "3.1.2", Description: "定时对媒体库进行刮削，补齐缺失元数据和图片。", Binary: "libraryscraper", Events: []string{"transfer.complete", "media.scraped"}, Permissions: []string{"config:read", "config:write", "kv:read", "kv:write", "media:read", "metadata:read", "media:write"}}
}
func (p *Plugin) Init(ctx context.Context, h *pluginsdk.HostClient, r pluginsdk.InitRequest) (*pluginsdk.InitResponse, error) {
	p.host = h
	p.cfg = defaults()
	if r.Config != nil {
		for k, v := range r.Config {
			switch k {
			case "enabled":
				p.cfg.Enabled, _ = v.(bool)
			case "onlyonce":
				p.cfg.OnlyOnce, _ = v.(bool)
			case "cron":
				p.cfg.Cron = fmt.Sprint(v)
			case "mode":
				p.cfg.Mode = fmt.Sprint(v)
			case "scraper_paths":
				p.cfg.ScraperPaths = fmt.Sprint(v)
			case "exclude_paths":
				p.cfg.ExcludePaths = fmt.Sprint(v)
			case "err_hosts":
				p.cfg.ErrHosts = fmt.Sprint(v)
			}
		}
	}
	return &pluginsdk.InitResponse{OK: true, Enabled: p.cfg.Enabled}, nil
}
func (p *Plugin) Stop(context.Context) error { return nil }
func (p *Plugin) UISchema(context.Context) (*pluginsdk.UISchema, error) {
	return &pluginsdk.UISchema{
		SchemaVersion: pluginsdk.UISchemaVersion,
		PluginID:      "LibraryScraper",
		Title:         "媒体库刮削",
		Subtitle:      "V3 兼容配置页",
		RenderMode:    pluginsdk.RenderModeJSONSchema,
		HeaderActions: []pluginsdk.UIActionButton{
			{ID: "run", Label: "立即运行一次", Variant: "primary", Action: "/run", RefreshAfter: true},
			{ID: "scan", Label: "扫描目标", Action: "/scan", RefreshAfter: true},
		},
		Tabs: []pluginsdk.UITab{
			{
				ID:    "config",
				Label: "配置",
				Sections: []pluginsdk.UISection{
					{
						ID: "settings", Kind: pluginsdk.SectionKindForm, Title: "刮削设置", SubmitAction: "/config", SubmitMethod: "POST",
						Fields: []pluginsdk.UIFormField{
							{Key: "enabled", Label: "启用插件", Type: "boolean", Default: p.cfg.Enabled},
							{Key: "onlyonce", Label: "立即运行一次", Type: "boolean", Default: p.cfg.OnlyOnce},
							{Key: "mode", Label: "覆盖模式", Type: "select", Default: "", Options: []pluginsdk.UIOption{{Label: "不覆盖已有元数据", Value: ""}, {Label: "覆盖所有元数据和图片", Value: "force_all"}}},
							{Key: "cron", Label: "执行周期", Type: "text", Placeholder: "5位cron表达式，留空自动", Default: p.cfg.Cron},
							{Key: "scraper_paths", Label: "刮削路径", Type: "textarea", Help: "每一行一个目录；目录后可加 #电影 或 #电视剧", ColSpan: 2, Default: p.cfg.ScraperPaths},
							{Key: "exclude_paths", Label: "排除路径", Type: "textarea", Help: "每一行一个目录", ColSpan: 2, Default: p.cfg.ExcludePaths},
							{Key: "err_hosts", Label: "错误主机", Type: "textarea", ColSpan: 2, Default: p.cfg.ErrHosts},
						},
					},
					{ID: "results", Kind: pluginsdk.SectionKindAlert, Tone: "info", Title: "运行结果", Description: "配置后点击「立即运行一次」触发扫描。"},
				},
			},
		},
	}, nil
}
func (p *Plugin) HandleAction(ctx context.Context, r *pluginsdk.ActionRequest) *pluginsdk.ActionResponse {
	switch r.Action {
	case "/config":
		if r.Method == "GET" {
			return pluginsdk.OK(p.cfg)
		}
		var c Config
		if err := r.DecodeJSON(&c); err != nil {
			return pluginsdk.Fail(err.Error())
		}
		p.mu.Lock()
		p.cfg = c
		p.mu.Unlock()
		if err := p.host.ConfigSave(ctx, map[string]any{"enabled": c.Enabled, "onlyonce": c.OnlyOnce, "cron": c.Cron, "mode": c.Mode, "scraper_paths": c.ScraperPaths, "exclude_paths": c.ExcludePaths, "err_hosts": c.ErrHosts}); err != nil {
			return pluginsdk.Fail(err.Error())
		}
		return pluginsdk.OK(c, "配置已保存")
	case "/scan":
		items := p.scan()
		return pluginsdk.OK(items)
	case "/run":
		items := p.scan()
		results := p.runScrape(ctx, items)
		return pluginsdk.OK(map[string]any{"count": len(items), "items": items, "results": results, "last_run": time.Now().Format(time.RFC3339)}, "扫描已完成")
	case "/status":
		return pluginsdk.OK(map[string]any{"enabled": p.cfg.Enabled, "cron": p.cfg.Cron, "paths": p.cfg.ScraperPaths})
	}
	return pluginsdk.Fail("未知操作")
}
func (p *Plugin) OnEvent(ctx context.Context, e pluginsdk.PluginEvent) error { return nil }
func (p *Plugin) scan() []ScrapeItem {
	p.mu.RLock()
	cfg := p.cfg
	p.mu.RUnlock()
	ex := splitLines(cfg.ExcludePaths)
	var out []ScrapeItem
	seen := map[string]bool{}
	for _, line := range splitLines(cfg.ScraperPaths) {
		path := line
		mtype := ""
		if i := strings.LastIndex(line, "#"); i > 0 {
			mtype = line[i+1:]
			path = line[:i]
		}
		if _, err := os.Stat(path); err != nil {
			continue
		}
		filepath.WalkDir(path, func(full string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return nil
			}
			if isExcluded(full, ex) || isTrickplay(full) {
				return nil
			}
			if !isMedia(full) {
				return nil
			}
			m := detectType(full, path, mtype)
			if m == "" {
				return nil
			}
			target := targetPath(full, path, m)
			key := target + "|" + m
			if !seen[key] {
				seen[key] = true
				out = append(out, ScrapeItem{Path: target, Type: m, TargetType: targetType(full, path, m)})
			}
			return nil
		})
	}
	return out
}
func splitLines(s string) []string {
	var out []string
	for _, v := range strings.Split(s, "\n") {
		if v = strings.TrimSpace(v); v != "" {
			out = append(out, v)
		}
	}
	return out
}
func isExcluded(full string, ex []string) bool {
	for _, e := range ex {
		if e != "" && (full == e || strings.HasPrefix(full, e+string(os.PathSeparator))) {
			return true
		}
	}
	return false
}
func isTrickplay(path string) bool {
	for _, part := range strings.Split(filepath.ToSlash(path), "/") {
		if strings.HasSuffix(strings.ToLower(part), ".trickplay") {
			return true
		}
	}
	return false
}
func isMedia(path string) bool {
	switch strings.ToLower(filepath.Ext(path)) {
	case ".mkv", ".mp4", ".avi", ".mov", ".wmv", ".ts", ".m2ts", ".rmvb", ".flv", ".webm", ".iso":
		return true
	}
	return false
}
func detectType(path, root, forced string) string {
	if forced == "电影" || forced == "movie" {
		return "电影"
	}
	if forced == "电视剧" || forced == "tv" {
		return "电视剧"
	}
	if strings.Contains(filepath.ToSlash(path), "电视剧") || strings.Contains(filepath.ToSlash(path), "TV") {
		return "电视剧"
	}
	if strings.Contains(filepath.ToSlash(path), "电影") || strings.Contains(filepath.ToSlash(path), "Movie") {
		return "电影"
	}
	return "电影"
}
func targetPath(path, root, m string) string {
	b := filepath.Base(path)
	l := strings.ToLower(b)
	if m == "电视剧" && (strings.Contains(l, "s0") || strings.Contains(l, "e0") || strings.Contains(l, "第")) {
		p := filepath.Dir(path)
		if strings.Contains(strings.ToLower(filepath.Base(p)), "season") || strings.Contains(strings.ToLower(filepath.Base(p)), "s0") {
			return filepath.Dir(p)
		}
		return p
	}
	return filepath.Dir(path)
}
func targetType(path, root, m string) string {
	if m == "电视剧" {
		return "dir"
	}
	return "dir"
}

type scrapeResult struct {
	Path     string `json:"path"`
	OK       bool   `json:"ok"`
	Message  string `json:"message"`
	Response string `json:"response,omitempty"`
}

func (p *Plugin) runScrape(ctx context.Context, items []ScrapeItem) []scrapeResult {
	out := make([]scrapeResult, 0, len(items))
	for _, it := range items {
		base := "http://127.0.0.1:3000"
		if v := os.Getenv("MP_PUBLIC_URL"); v != "" {
			base = strings.TrimRight(v, "/")
		}
		q := url.Values{}
		q.Set("path", it.Path)
		q.Set("type_name", mapTypeName(it.Type))
		if isDir(it.Path) {
			if src, id := parseNFOIdentity(filepath.Join(it.Path, "tvshow.nfo")); id != "" {
				_ = src
				q.Set("tmdbid", id)
			} else if _, id := parseNFOIdentity(filepath.Join(it.Path, "movie.nfo")); id != "" {
				q.Set("tmdbid", id)
			}
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/api/v1/media/scrape/local?"+q.Encode(), bytes.NewReader([]byte("{}")))
		res := scrapeResult{Path: it.Path}
		if err == nil {
			req.Header.Set("Content-Type", "application/json")
			if k := os.Getenv("API_TOKEN"); k != "" {
				req.Header.Set("X-API-KEY", k)
			}
			if resp, derr := http.DefaultClient.Do(req); derr != nil {
				err = derr
			} else {
				defer resp.Body.Close()
				b, _ := io.ReadAll(io.LimitReader(resp.Body, 8192))
				res.OK = resp.StatusCode < 400
				res.Response = string(b)
			}
		}
		if err != nil {
			res.Message = err.Error()
		}
		out = append(out, res)
	}
	return out
}
func isDir(p string) bool { st, err := os.Stat(p); return err == nil && st.IsDir() }
func mapTypeName(t string) string {
	if t == "电视剧" {
		return "tv"
	}
	return "movie"
}
func parseNFOIdentity(path string) (string, string) {
	var root struct {
		UniqueIDs []struct {
			Type  string `xml:"type,attr"`
			Value string `xml:",chardata"`
		} `xml:"uniqueid"`
		TMDB string `xml:"tmdbid"`
		IMDB string `xml:"imdbid"`
		TVDB string `xml:"tvdbid"`
	}
	b, err := os.ReadFile(path)
	if err != nil || xml.Unmarshal(b, &root) != nil {
		return "", ""
	}
	for _, u := range root.UniqueIDs {
		if strings.EqualFold(u.Type, "tmdb") && validID(u.Value) {
			return "TMDB", strings.TrimSpace(u.Value)
		}
		if strings.EqualFold(u.Type, "imdb") && strings.TrimSpace(u.Value) != "" {
			return "IMDb", strings.TrimSpace(u.Value)
		}
		if strings.EqualFold(u.Type, "tvdb") && validID(u.Value) {
			return "TVDB", strings.TrimSpace(u.Value)
		}
	}
	if validID(root.TMDB) {
		return "TMDB", strings.TrimSpace(root.TMDB)
	}
	if root.IMDB != "" {
		return "IMDb", strings.TrimSpace(root.IMDB)
	}
	if validID(root.TVDB) {
		return "TVDB", strings.TrimSpace(root.TVDB)
	}
	return "", ""
}
func validID(s string) bool {
	s = strings.TrimSpace(strings.ToLower(s))
	if s == "" || s == "none" || s == "null" || s == "nil" || s == "undefined" || s == "nan" {
		return false
	}
	var n int
	_, err := fmt.Sscanf(s, "%d", &n)
	return err == nil && n > 0
}
func main() {
	if err := pluginsdk.Serve(&Plugin{}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
