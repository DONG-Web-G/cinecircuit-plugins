package main

import (
	"context"
	"fmt"
	"github.com/4Nest/moviepilot-neo-go/pkg/pluginsdk"
	"os"
)

type Plugin struct {
	host *pluginsdk.HostClient
	cfg  map[string]any
}

func (p *Plugin) Manifest() pluginsdk.Manifest {
	return pluginsdk.Manifest{APIVersion: 1, Runtime: "binary", ID: "cast_profile_enricher", StorageNamespace: "cast_profile_enricher", Name: "cast_profile_enricher", Version: "1.0.0", Description: "Neo binary migration", Binary: "cast_profile_enricher", Permissions: []string{"config:read", "config:write", "kv:read", "kv:write"}}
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
	return &pluginsdk.UISchema{SchemaVersion: pluginsdk.UISchemaVersion, PluginID: "cast_profile_enricher", Title: "cast_profile_enricher", RenderMode: "json_schema", Tabs: []pluginsdk.UITab{{ID: "config", Label: "配置", Sections: []pluginsdk.UISection{{ID: "settings", Kind: pluginsdk.SectionKindForm, Title: "基础配置", SubmitAction: "/config", SubmitMethod: "POST", Fields: []pluginsdk.UIFormField{{Key: "enabled", Label: "启用插件", Type: "boolean", Default: true}}}}}}}, nil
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
