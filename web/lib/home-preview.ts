import { readFile } from "node:fs/promises";
import path from "node:path";
import { designTokenRule } from "@/lib/design-tokens-css";

const source = path.resolve(process.cwd(), "components/home-design/apartment.html");

export function isLocalPreviewRequest(request: Request) {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
    && (!origin || origin === `http://${host}` || origin === `https://${host}`)
    && request.headers.get("sec-fetch-site") !== "cross-site";
}

export async function loadHomePreview() {
  const fragment = await readFile(source, "utf8");
  if (!fragment.includes('id="wyn-home-preview"') || !fragment.includes("<script type=\"module\">")) throw new Error("Invalid preview source");
  // Use the installed local engine. No model or dependency is fetched from a CDN.
  const local = fragment.replaceAll("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js", "/home-design/three/three.module.js");
  if (/<script[^>]+src\s*=|(?:import\s*\(?\s*['"]https?:)/i.test(local)) throw new Error("Remote preview script rejected");
  const tokens = await designTokenRule();
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Home design · 3D preview</title><link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27/%3E"><style>
    ${tokens}
    :root{color-scheme:light dark;--bg:var(--ds-background,light-dark(#f8f6f0,#242722));--fg:var(--ds-foreground,light-dark(#343a32,#ecece2));--muted:var(--ds-muted-foreground,light-dark(#656c60,#b9c0b1));--line:var(--ds-border,light-dark(#d4d8cd,#4a5146));--surface:var(--ds-card,var(--bg));--hover:var(--ds-muted,var(--line));--ring:var(--ds-ring,var(--fg));font:14px/1.5 system-ui,sans-serif;color:var(--fg);background:var(--bg)}
    *{box-sizing:border-box}body{margin:0;padding:12px}button,input,select{font:inherit}button,select{color:var(--fg);background:var(--surface);border:1px solid var(--line);border-radius:8px;min-height:44px;padding:8px 12px;max-width:100%}button{cursor:pointer;border-radius:10px;font-weight:500}button:hover:not(:disabled),select:hover:not(:disabled){background:var(--hover)}button[aria-pressed="true"]{background:var(--hover);border-color:var(--fg)}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--ring);outline-offset:3px}.viz-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.form-label{display:grid;gap:4px;min-width:0}.form-check{display:flex;align-items:center;gap:6px;min-height:44px}.form-range{max-width:160px;min-height:30px;accent-color:var(--fg)}.text-small{font-size:12px}.text-muted{color:var(--muted)}
    /* Office-style HUD: the model fills the frame and controls float over it in four corners. */
    html,body{height:100%}body{padding:0;overflow:hidden}
    #wyn-home-preview{position:relative;height:100dvh;overflow:hidden}
    #wyn-home-preview:fullscreen{padding:0;overflow:hidden}
    #wyn-home-preview .home-intro{display:none}
    #wyn-home-preview .wyn-stage{position:absolute!important;inset:0;height:auto!important}
    #wyn-home-preview .hud{position:absolute;z-index:4;display:flex;flex-direction:column;gap:8px;pointer-events:none}
    #wyn-home-preview .hud>*{pointer-events:auto}
    #wyn-home-preview .hud .viz-controls{margin:0}
    #wyn-home-preview .hud-card{background:color-mix(in srgb,var(--surface) 90%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:14px;box-shadow:0 2px 10px rgb(0 0 0/.08)}
    #wyn-home-preview .hud-tl{top:12px;left:12px;max-width:calc(100% - 352px)}
    #wyn-home-preview .hud-tr{top:12px;right:12px;width:316px;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain}
    #wyn-home-preview .hud-bl{left:12px;bottom:12px;max-width:min(560px,calc(100% - 200px))}
    /* View modes read as one segmented control. */
    #wyn-home-preview .hud [aria-label="Navigation mode"]{align-self:flex-start;gap:2px;padding:4px;flex-wrap:nowrap}
    #wyn-home-preview .hud [aria-label="Navigation mode"] button{border-color:transparent;background:transparent;white-space:nowrap}
    #wyn-home-preview .hud [aria-label="Navigation mode"] button[aria-pressed="true"]{background:var(--hover);border-color:var(--line)}
    /* Rooms are a single scrollable row of chips. */
    #wyn-home-preview .hud [aria-label="Camera views"]{flex-wrap:nowrap;overflow-x:auto;gap:6px;padding:2px;scrollbar-width:none}
    #wyn-home-preview .hud [aria-label="Camera views"] button{flex-shrink:0;min-height:40px;padding:6px 12px;border-radius:999px;background:color-mix(in srgb,var(--surface) 90%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
    #wyn-home-preview .hud-panel>summary{display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 14px;font-weight:600;list-style:none;cursor:pointer}
    #wyn-home-preview .hud-panel>summary::-webkit-details-marker{display:none}
    #wyn-home-preview .hud-panel>summary::after{content:"";width:8px;height:8px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;rotate:45deg;translate:0 -2px;transition:rotate .15s}
    #wyn-home-preview .hud-panel[open]>summary::after{rotate:225deg;translate:0 2px}
    #wyn-home-preview .hud-panel-body{display:grid;gap:10px;padding:2px 14px 14px}
    #wyn-home-preview .hud-panel .viz-controls{flex-direction:column;align-items:stretch;gap:10px}
    #wyn-home-preview .hud-panel select,#wyn-home-preview .hud-panel .form-range{width:100%;max-width:none}
    #wyn-home-preview .hud-panel .home-actions{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:8px;padding:0;border:0;background:none}
    #wyn-home-preview .hud-panel .home-actions select{max-width:none}
    #wyn-home-preview .hud-panel [data-stand]{grid-column:2}
    #wyn-home-preview .hud-panel [data-posture]{grid-column:1;grid-row:3;align-self:center}
    #wyn-home-preview .hud-panel .asset-lab{margin-top:4px}
    #wyn-home-preview .hud-chip{padding:6px 12px;font-size:12px;line-height:1.45;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #wyn-home-preview .hud-chip:empty{display:none}
    @media(prefers-reduced-motion:reduce){#wyn-home-preview .hud-panel>summary::after{transition:none}}
    @media(max-width:640px){
      #wyn-home-preview .hud-tl{left:8px;right:8px;top:8px;max-width:none}
      #wyn-home-preview .hud [aria-label="Navigation mode"]{align-self:stretch;overflow-x:auto}
      #wyn-home-preview .hud [aria-label="Navigation mode"] button{flex:1;padding-inline:6px;font-size:13px}
      #wyn-home-preview .hud [aria-label="Camera views"] button{min-height:44px}
      #wyn-home-preview .hud-tr{top:auto;bottom:8px;left:8px;right:8px;width:auto;max-height:46%}
      #wyn-home-preview .hud-bl,#wyn-home-preview [data-help]{display:none}
      #wyn-home-preview[data-mode="walk"][data-posture="standing"] .hud-tr{display:none}
    }
  </style><script>try{document.documentElement.style.colorScheme=localStorage.getItem('os-theme')||'light dark'}catch{}</script></head><body>${local}
  <script>
    // Regroup the model's controls into HUD corners before its module script runs (modules are deferred).
    // Nodes move, never change: every data-* hook and listener target stays the same element.
    (()=>{const root=document.getElementById('wyn-home-preview');if(!root)return;
      const q=s=>root.querySelector(s),row=s=>q(s)?.closest('.viz-controls')??null;
      const hud=(cls)=>{const el=document.createElement('div');el.className='hud '+cls;root.appendChild(el);return el};
      const panel=(title,open,nodes)=>{const d=document.createElement('details');d.className='hud-panel hud-card';d.open=open;const s=document.createElement('summary');s.textContent=title;const b=document.createElement('div');b.className='hud-panel-body';for(const n of nodes)if(n)b.appendChild(n);d.append(s,b);return d};
      const tl=hud('hud-tl'),tr=hud('hud-tr'),bl=hud('hud-bl');
      const modes=q('[aria-label="Navigation mode"]'),help=q('[data-help]');
      if(modes){modes.classList.add('hud-card');tl.appendChild(modes)}
      if(q('[aria-label="Camera views"]'))tl.appendChild(q('[aria-label="Camera views"]'));
      tr.appendChild(panel('Doors and seats',!matchMedia('(max-width: 640px)').matches,[q('.home-actions')]));
      tr.appendChild(panel('Scene settings',false,[row('[data-fov]'),row('[data-light]'),q('[aria-label="Realism study"]'),q('[data-quality-state]'),q('.asset-lab')]));
      const status=q('[data-status]');if(status){status.classList.add('hud-card','hud-chip');bl.appendChild(status);new MutationObserver(()=>{status.title=status.textContent}).observe(status,{childList:true,characterData:true,subtree:true})}
      if(help){help.classList.add('hud-card','hud-chip');bl.appendChild(help)}
    })();
    const report=()=>{const root=document.getElementById('wyn-home-preview');const failed=root?.querySelector('[role="alert"]');if(root?.dataset.ready==='true'){window.parent.postMessage({type:'home-preview-ready'},location.origin);return true}if(failed){window.parent.postMessage({type:'home-preview-error'},location.origin);return true}return false};
    const watcher=new MutationObserver(()=>{if(report())watcher.disconnect()});watcher.observe(document.body,{subtree:true,attributes:true,childList:true});report();
    const syncTheme=()=>{try{document.documentElement.style.colorScheme=localStorage.getItem('os-theme')||'light dark'}catch{}};addEventListener('storage',syncTheme);
  </script></body></html>`;
}
