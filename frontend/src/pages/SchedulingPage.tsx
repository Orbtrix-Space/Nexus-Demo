import { TaskingYieldGauge } from "../components/TaskingYieldGauge";
import { ConstellationGantt } from "../components/ConstellationGantt";
import type {
  ScheduledTask, RejectedRequest, GsContact, SatelliteInfo,
} from "../api/client";
import type { FilterMode } from "../components/TopNav";
import { PageHeader } from "./PageHeader";

interface Props {
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
  gsContacts: GsContact[];
  satellites: SatelliteInfo[];
  horizonStart: Date;
  horizonEnd: Date;
  filter: FilterMode;
  focusReq: string | null;
}

export function SchedulingPage({
  scheduled, rejected, gsContacts, satellites,
  horizonStart, horizonEnd, filter, focusReq,
}: Props) {
  return (
    <div className="grid grid-rows-[auto_minmax(0,1fr)] gap-3 min-h-0 h-full">
      <PageHeader
        title="Scheduling"
        subtitle="constellation Gantt · per-satellite swimlanes"
      />
      <div className="flex gap-3 min-h-0">
        <div className="w-72 shrink-0 min-h-0">
          <TaskingYieldGauge
            scheduled={scheduled.length}
            rejected={rejected.length}
          />
        </div>
        <div className="flex-1 min-w-0 min-h-0">
          <ConstellationGantt
            scheduled={scheduled}
            rejected={rejected}
            gsContacts={gsContacts}
            satellites={satellites}
            horizonStart={horizonStart}
            horizonEnd={horizonEnd}
            filter={filter}
            focusRequestId={focusReq}
          />
        </div>
      </div>
    </div>
  );
}
