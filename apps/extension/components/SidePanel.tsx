import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  Captions, ChevronDown, FileText, MessageSquare, Play, Settings2, SquarePlay,
} from "lucide-react";
import { formatTime, type Video, type VideoPage } from "@tubemind/shared";
import { useShallow } from "zustand/react/shallow";
import { useVideoContext } from "../lib/panel-context";
import { useTheme } from "../lib/theme";

const views = [
  { label: "Chat", Icon: MessageSquare, title: "Video chat", detail: "Chat will be available once transcript and AI support are connected." },
  { label: "Summary", Icon: FileText, title: "Video summary", detail: "Summaries will be available once transcript and AI support are connected." },
  { label: "Transcript", Icon: Captions, title: "Video transcript", detail: "Transcript reading and import are coming in the next phase." },
] as const;

const pageMessages = {
  "not-youtube": ["Open a YouTube video", "Play a standard YouTube video in this window to see its details here."],
  "no-video": ["Choose a video", "Open a standard watch page to see its video details."],
  shorts: ["Shorts are unsupported", "Open a standard YouTube watch page."],
  live: ["Live streams are unsupported", "Choose a video with recorded playback."],
  connecting: ["Waiting for YouTube", "The panel will update when it connects. If the extension was just installed or reloaded, reload the YouTube tab."],
} satisfies Record<Exclude<VideoPage["kind"], "watch">, [string, string]>;

function VideoCard({ video }: { video: Video }) {
  const [expanded, setExpanded] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <section className="video-card" aria-label="Current video">
      <button type="button" className="video-heading" aria-controls="video-details" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span className="video-kicker"><SquarePlay size={16} aria-hidden="true" /> Current video</span>
        <ChevronDown size={17} aria-hidden="true" className={expanded ? "rotate-180" : ""} />
        {!expanded && <span className="col-span-2 truncate text-sm font-semibold">{video.title ?? "YouTube video"}</span>}
      </button>
      <div id="video-details" hidden={!expanded}>
        <div className="video-info">
          <div className="thumbnail">
            {imageFailed ? <Play size={18} aria-hidden="true" /> : (
              <img src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt="" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />
            )}
            {video.duration !== null && <span className="duration">{formatTime(video.duration)}</span>}
          </div>
          <div className="min-w-0">
            <h2 className="video-title">{video.title ?? "YouTube video"}</h2>
            <p className="channel">{video.channel ?? "Channel unavailable"}</p>
          </div>
        </div>
        <div className="video-meta"><Captions size={15} aria-hidden="true" /> Transcript unavailable in Phase 1</div>
      </div>
    </section>
  );
}

function VideoViews() {
  const [selected, setSelected] = useState(0);
  const view = views[selected]!;
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const targets: Record<string, number> = {
      ArrowLeft: (selected + views.length - 1) % views.length,
      ArrowRight: (selected + 1) % views.length,
      Home: 0,
      End: views.length - 1,
    };
    const target = targets[event.key];
    if (typeof target !== "number") return;
    event.preventDefault();
    setSelected(target);
    document.getElementById(`tab-${target}`)?.focus();
  }
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Video tools">
        {views.map(({ label, Icon }, index) => (
          <button key={label} type="button" role="tab" id={`tab-${index}`} aria-selected={index === selected}
            aria-controls="video-view" tabIndex={index === selected ? 0 : -1} onClick={() => setSelected(index)} onKeyDown={onTabKey}>
            <Icon size={15} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      <section className="empty" role="tabpanel" id="video-view" aria-labelledby={`tab-${selected}`} tabIndex={0}>
        <span className="empty-icon"><view.Icon size={25} aria-hidden="true" /></span>
        <h2>{view.title}</h2>
        <p>{view.detail}</p>
      </section>
    </>
  );
}

function Settings({ close, preferences }: { close: () => void; preferences: ReturnType<typeof useTheme> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { theme, saveTheme, saveError, themes } = preferences;
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog className="settings" ref={dialog} aria-labelledby="settings-title"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <h2 id="settings-title">Settings</h2>
      <fieldset>
        <legend>Appearance</legend>
        <div className="theme-options">
          {themes.map((option) => (
            <label key={option}>
              <input type="radio" name="theme" checked={theme === option} onChange={() => saveTheme(option)} />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      {saveError && <p role="alert">Could not save the theme. Try again.</p>}
      <button className="text-button" type="button" onClick={close}>Done</button>
    </dialog>
  );
}

export function SidePanel({ retry }: { retry: () => void }) {
  const { context, failed } = useVideoContext(useShallow((state) => state));
  const [settings, setSettings] = useState(false);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const preferences = useTheme();
  const page = context?.page;
  const status = page?.kind === "watch" ? "Transcript unavailable" : failed ? "Connection failed"
    : !page || page.kind === "connecting" ? "Detecting video" : "Waiting for a video";

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand-icon"><Play size={17} fill="currentColor" aria-hidden="true" /></span>
        <h1>TubeMind <span>AI</span></h1>
        <button className="icon-button" type="button" aria-label="Settings" ref={settingsButton} onClick={() => setSettings(true)}>
          <Settings2 size={19} aria-hidden="true" />
        </button>
      </header>
      <main>
        <p className="status" role="status"><span aria-hidden="true" />{status}</p>
        {page?.kind === "watch" ? (
          <div className="contents" key={`${context?.tabId}:${page.video.id}`}>
            <VideoCard video={page.video} />
            <VideoViews />
          </div>
        ) : (
          <section className="empty open-video">
            <span className="empty-icon"><SquarePlay size={27} aria-hidden="true" /></span>
            <h2>{failed ? "Could not connect" : page ? pageMessages[page.kind][0] : "Detecting video"}</h2>
            <p>{failed ? "Retry the connection to the extension." : page ? pageMessages[page.kind][1] : "Looking for a video in the active tab."}</p>
            {(failed || page?.kind === "connecting") && <button className="text-button" type="button" onClick={retry}>Retry</button>}
          </section>
        )}
      </main>
      {settings && <Settings preferences={preferences} close={() => {
        setSettings(false);
        requestAnimationFrame(() => settingsButton.current?.focus());
      }} />}
    </div>
  );
}
