import { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Church, MessageSquarePlus, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface MobileRecord {
  status: AttendanceStatus;
  note: string;
  massAttended: boolean;
}

interface Props {
  students: { id: string; name: string }[];
  // The row being edited, or undefined when the list is only shown.
  editingOf: (studentId: string) => MobileRecord | undefined;
  savedOf: (studentId: string) => { status?: AttendanceStatus; note?: string | null; massAttended?: boolean };
  onChange: (studentId: string, changes: Partial<MobileRecord>) => void;
}

const STATUS_BUTTONS = [
  { value: 'present' as const, label: 'Có mặt', icon: CheckCircle2, on: 'border-success bg-success text-success-foreground' },
  { value: 'absent' as const, label: 'Vắng', icon: XCircle, on: 'border-destructive bg-destructive text-destructive-foreground' },
  { value: 'excused' as const, label: 'Có phép', icon: AlertCircle, on: 'border-foreground/30 bg-muted text-foreground' },
];

const STATUS_BADGE: Record<AttendanceStatus, { label: string; variant: 'present' | 'absent' | 'late' | 'excused' }> = {
  present: { label: 'Có mặt', variant: 'present' },
  late: { label: 'Trễ', variant: 'late' },
  absent: { label: 'Vắng', variant: 'absent' },
  excused: { label: 'Có phép', variant: 'excused' },
};

// Phone layout of the Sunday roll: one card per student, big buttons, one tap per answer.
export function AttendanceMobileList({ students, editingOf, savedOf, onChange }: Props) {
  // Notes stay folded until asked for, unless the student already has one.
  const [openNotes, setOpenNotes] = useState<Set<string>>(new Set());
  const openNote = (id: string) => setOpenNotes(current => new Set(current).add(id));

  return (
    <ul className="divide-y">
      {students.map((student, index) => {
        const editing = editingOf(student.id);
        const saved = savedOf(student.id);

        if (!editing) {
          return (
            <li key={student.id} className="py-3">
              <div className="flex items-start gap-3">
                <span className="w-6 shrink-0 pt-0.5 text-right text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{student.name}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {saved.status ? (
                      <Badge variant={STATUS_BADGE[saved.status].variant}>{STATUS_BADGE[saved.status].label}</Badge>
                    ) : (
                      <Badge variant="outline">Chưa điểm danh</Badge>
                    )}
                    {saved.massAttended === undefined ? (
                      <Badge variant="outline">Lễ: chưa ghi nhận</Badge>
                    ) : saved.massAttended ? (
                      <Badge variant="present">Có dự lễ</Badge>
                    ) : (
                      <Badge variant="absent">Không dự lễ</Badge>
                    )}
                  </div>
                  {saved.note && <p className="mt-1.5 text-sm text-muted-foreground">{saved.note}</p>}
                </div>
              </div>
            </li>
          );
        }

        const noteOpen = openNotes.has(student.id) || !!editing.note;
        return (
          <li key={student.id} className="py-3">
            <div className="flex items-center gap-3">
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted-foreground">{index + 1}</span>
              <p className="min-w-0 flex-1 font-medium text-foreground">{student.name}</p>
              <button
                type="button"
                onClick={() => onChange(student.id, { massAttended: !editing.massAttended })}
                aria-pressed={editing.massAttended}
                aria-label={`Thánh lễ: ${student.name}`}
                className={cn(
                  'flex h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors',
                  editing.massAttended ? 'border-success/40 bg-success/10 text-success' : 'border-input text-muted-foreground',
                )}
              >
                {editing.massAttended ? <Check className="h-4 w-4" aria-hidden="true" /> : <Church className="h-4 w-4" aria-hidden="true" />}
                Dự lễ
              </button>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 pl-9" role="radiogroup" aria-label={`Giáo lý: ${student.name}`}>
              {STATUS_BUTTONS.map(option => {
                const active = editing.status === option.value || (option.value === 'present' && editing.status === 'late');
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange(student.id, { status: option.value })}
                    className={cn(
                      'flex h-11 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium transition-colors',
                      active ? option.on : 'border-input bg-card text-foreground',
                    )}
                  >
                    <option.icon className="h-4 w-4" aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 pl-9">
              {noteOpen ? (
                <Textarea
                  placeholder="Ghi chú..."
                  className="min-h-[44px] resize-none"
                  value={editing.note}
                  onChange={event => onChange(student.id, { note: event.target.value })}
                  aria-label={`Ghi chú: ${student.name}`}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => openNote(student.id)}
                  className="flex h-9 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  Thêm ghi chú
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
