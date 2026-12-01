import type { PlatformProject } from "./types";
import { cardClass, curseforgeButton, modrinthButton, platformName } from "./ui";

/** Green top box of a project page, the store buttons are centered next to summary and loader tags */
export default function ProjectHeader({ project, curseforge, fallbackName }: { project: PlatformProject | undefined; curseforge: PlatformProject | undefined; fallbackName: string }) {
  return (
    <header className={`flex items-center gap-5 p-5 ${cardClass("highlight")}`}>
      {project?.icon ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={project.icon} alt="" width={96} height={96} className="h-20 w-20 shrink-0 self-start rounded-[20px] bg-mr-button object-cover md:h-24 md:w-24" />
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl font-bold text-mr-contrast">{project?.name ?? fallbackName}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            {project?.summary ? <p className="max-w-2xl text-mr-text">{project.summary}</p> : null}
            <p className="mt-2 flex flex-wrap gap-2 text-xs">
              {(project?.loaders ?? []).map((l) => <span key={l} className="rounded-full border border-mr-brand/25 bg-mr-brand/10 px-2.5 py-1 font-semibold text-mr-brand/90">{platformName(l)}</span>)}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            {project ? <a href={project.url} target="_blank" rel="noreferrer" className={`${modrinthButton} text-center`}>View on Modrinth</a> : null}
            {curseforge ? <a href={curseforge.url} target="_blank" rel="noreferrer" className={`${curseforgeButton} text-center`}>View on CurseForge</a> : null}
          </div>
        </div>
      </div>
    </header>
  );
}
