import { CoordinatorReport } from '@/lib/types';
import { Panel } from '@/components/ui/Panel';
import { Badge } from '@/components/ui/Badge';
import { CheckCircle2, XCircle, MapPin } from 'lucide-react';

const RISK_TONE: Record<string, 'low' | 'moderate' | 'high' | 'severe'> = {
  low: 'low',
  moderate: 'moderate',
  high: 'high',
  severe: 'severe',
};

export function EmergencyReportCard({ report }: { report: CoordinatorReport }) {
  return (
    <Panel className="p-6">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <span className="font-mono text-xs uppercase tracking-widest text-fog">Emergency Report</span>
        <Badge tone={RISK_TONE[report.riskLevel]}>{report.riskLevel} risk</Badge>
      </div>

      <div className="mt-4 flex items-center gap-2 font-mono text-xs text-fog">
        <MapPin className="h-3.5 w-3.5 text-data" />
        {report.location.label || `${report.location.lat.toFixed(3)}, ${report.location.lng.toFixed(3)}`}
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs font-mono text-fog">
          <span>CONFIDENCE SCORE</span>
          <span className="text-paper">{report.confidenceScore}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-panel2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-data to-ok transition-all"
            style={{ width: `${report.confidenceScore}%` }}
          />
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-paper">{report.summary}</p>

      {report.recommendations.length > 0 && (
        <div className="mt-6">
          <span className="font-mono text-xs uppercase tracking-widest text-fog">Recommendations</span>
          <ul className="mt-3 space-y-2">
            {report.recommendations.map((rec, i) => (
              <li key={i} className="flex gap-2 text-sm text-fog">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal" />
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6">
        <span className="font-mono text-xs uppercase tracking-widest text-fog">Data Sources</span>
        <div className="mt-3 space-y-1.5">
          {report.dataSources.map((d) => (
            <div key={d.agent} className="flex items-center justify-between rounded-lg border border-line bg-panel2 px-3 py-2 font-mono text-xs">
              <span className="capitalize text-fog">{d.agent} agent</span>
              {d.status === 'ok' ? (
                <span className="flex items-center gap-1 text-ok"><CheckCircle2 className="h-3.5 w-3.5" /> settled</span>
              ) : (
                <span className="flex items-center gap-1 text-alert"><XCircle className="h-3.5 w-3.5" /> {d.status}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-line pt-4 text-xs text-fog">
        Generated {new Date(report.generatedAt).toLocaleTimeString()} · Not a substitute for official emergency guidance.
      </div>
    </Panel>
  );
}
