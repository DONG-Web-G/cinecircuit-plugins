package main

import (
	"context"
	"fmt"
	"github.com/4Nest/moviepilot-neo-go/pkg/pluginsdk"
	"os"
	"strings"
)

type Plugin struct {
	host *pluginsdk.HostClient
	cfg  map[string]any
}

func (p *Plugin) Manifest() pluginsdk.Manifest {
	return pluginsdk.Manifest{APIVersion: 1, Runtime: "binary", ID: "torrent_transfer", StorageNamespace: "torrent_transfer", Name: "转移做种", Version: "1.0.0", Description: "Neo binary migration", Binary: "torrent_transfer", Permissions: []string{"config:read", "config:write", "kv:read", "kv:write"}}
}
func (p *Plugin) Init(ctx context.Context, h *pluginsdk.HostClient, r pluginsdk.InitRequest) (*pluginsdk.InitResponse, error) {
	p.host = h
	p.cfg = r.Config
	if p.cfg == nil {
		p.cfg = map[string]any{"enabled": true}
	}
	return &pluginsdk.InitResponse{OK: true, Enabled: true}, nil
}
func (p *Plugin) Stop(context.Context) error { return nil }
func (p *Plugin) UISchema(context.Context) (*pluginsdk.UISchema, error) {
	return &pluginsdk.UISchema{SchemaVersion: pluginsdk.UISchemaVersion, PluginID: "torrent_transfer", Title: "转移做种", RenderMode: "json_schema", Tabs: []pluginsdk.UITab{{ID: "config", Label: "配置", Sections: []pluginsdk.UISection{{ID: "settings", Kind: pluginsdk.SectionKindForm, Title: "基础配置", SubmitAction: "/config", SubmitMethod: "POST", Fields: []pluginsdk.UIFormField{{Key: "enabled", Label: "启用插件", Type: "boolean", Default: true}}}}}}}, nil
}
func (p *Plugin) transfer(ctx context.Context) *pluginsdk.ActionResponse {
	from, _ := p.cfg["fromdownloader"].(string)
	to, _ := p.cfg["todownloader"].(string)
	if from == "" || to == "" {
		return pluginsdk.Fail("请配置源和目标下载器")
	}
	snaps, err := p.host.ListDownloaders(ctx)
	if err != nil {
		return pluginsdk.Fail(err.Error())
	}
	var total, ok int
	for _, d := range snaps {
		if d.Name != from {
			continue
		}
		for _, t := range d.Torrents {
			h, _ := t["hash"].(string)
			if h == "" {
				continue
			}
			total++
			save, _ := t["save_path"].(string)
			for _, m := range strings.Split(fmt.Sprint(p.cfg["path_mappings"]), "\n") {
				a := strings.SplitN(m, "#", 2)
				if len(a) == 2 && strings.HasPrefix(save, a[0]) {
					save = a[1] + strings.TrimPrefix(save, a[0])
				}
			}
			_, e := p.host.TransferTorrent(ctx, pluginsdk.TransferTorrentRequest{SourceDownloader: from, TargetDownloader: to, Hash: h, SavePath: save, Recheck: true, Tags: []string{"转移做种"}})
			if e == nil {
				ok++
			}
		}
	}
	return pluginsdk.OK(map[string]any{"total": total, "success": ok})
}

func (p *Plugin) HandleAction(ctx context.Context, r *pluginsdk.ActionRequest) *pluginsdk.ActionResponse {
	if r.Action == "/config" {
		if r.Method == "GET" {
			return pluginsdk.OK(p.cfg)
		}
		var c map[string]any
		if r.DecodeJSON(&c) != nil {
			return pluginsdk.Fail("配置格式错误")
		}
		p.cfg = c
		if p.host.ConfigSave(ctx, c) != nil {
			return pluginsdk.Fail("保存失败")
		}
		return pluginsdk.OK(c, "配置已保存")
	}
	return pluginsdk.Fail("未知操作")
}
func (p *Plugin) OnEvent(context.Context, pluginsdk.PluginEvent) error { return nil }
func main() {
	if err := pluginsdk.Serve(&Plugin{}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
