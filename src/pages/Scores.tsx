import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useActiveAcademicYear } from '@/hooks/useAcademicYears';
import { currentTermOf } from '@/lib/terms';
import { MainLayout } from '@/components/layout/MainLayout';
import { FilterBar } from '@/components/common/FilterBar';
import { EmptyState } from '@/components/common/EmptyState';
import { StatTile } from '@/components/common/StatTile';
import { MobileActionBar } from '@/components/common/MobileActionBar';
import { useIsMobile } from '@/hooks/use-mobile';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { useClasses } from '@/hooks/useClasses';
import { useSelectedClass } from '@/hooks/useSelectedClass';
import { useStudents } from '@/hooks/useStudents';
import { useMyProfile } from '@/hooks/useMyProfile';
import {
  useClassScores,
  useClassTestCounts,
  useSaveClassScores,
  useSetTestCount,
  type ScoreChange,
} from '@/hooks/useScores';
import {
  MAX_TESTS_PER_TERM,
  buildScoreIndex,
  classAverage,
  parseScoreInput,
  round1,
  scoreKey,
  studentAverages,
  termAverage,
} from '@/lib/scoring';
import { useAuth } from '@/contexts/AuthContext';
import { ScoreBadge } from '@/components/scores/ScoreBadge';
import { cn } from '@/lib/utils';
import { Save, TrendingUp, Award, BookOpen, Loader2, Database, Users, Plus, Minus, Star } from 'lucide-react';
import { toast } from 'sonner';

type Tab = '1' | '2' | 'year';

export default function Scores() {
  const { user, userRole } = useAuth();
  const { data: myProfile } = useMyProfile(user?.id);
  const { data: classes, isLoading: classesLoading } = useClasses();
  // Links from the class page pass ?classId=, which wins over the remembered class.
  const [searchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const [selectedClass, setSelectedClass] = useSelectedClass(classes, { initial: searchParams.get('classId') || '' });
  const { data: activeYear } = useActiveAcademicYear();
  const [tab, setTabState] = useState<Tab>(() => String(currentTermOf(null)) as Tab);
  const [tabTouched, setTabTouched] = useState(false);
  const setTab = (value: Tab) => { setTabTouched(true); setTabState(value); };
  // Open the current term from the active year's term dates once they load.
  useEffect(() => {
    if (activeYear && !tabTouched) setTabState(String(currentTermOf(activeYear)) as Tab);
  }, [activeYear, tabTouched]);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  // What the user typed, by score key. Kept as text so "7." can be typed on the way to "7.5".
  const [draft, setDraft] = useState<Record<string, string>>({});

  // Nothing is loaded until a class is chosen.
  const { data: students, isLoading: studentsLoading } = useStudents(selectedClass || undefined, 'active', !!selectedClass);
  const { data: scoreRecords, isLoading: scoresLoading } = useClassScores(selectedClass || undefined);
  const { data: testCounts, isLoading: countsLoading } = useClassTestCounts(selectedClass || undefined);
  const saveScores = useSaveClassScores(selectedClass || undefined);
  const setTestCount = useSetTestCount(selectedClass || undefined);

  const classStudents = useMemo(() => students ?? [], [students]);
  const selectedClassInfo = classes?.find(c => c.id === selectedClass);
  const scoreIndex = useMemo(() => buildScoreIndex(scoreRecords ?? []), [scoreRecords]);

  // Admins score every class. Everyone else only the classes they teach.
  const canManage =
    userRole === 'admin' || !!myProfile?.classes.some(c => c.id === selectedClass);

  const term = tab === 'year' ? null : Number(tab);
  const testCount = term ? testCounts?.[term] ?? 1 : 1;
  const testSeqs = Array.from({ length: testCount }, (_, i) => i + 1);

  const handleClassChange = (classId: string) => {
    setSelectedClass(classId);
    setIsEditing(false);
  };

  // The score shown for a cell: what is being typed while editing, otherwise what is saved.
  const valueOf = (studentId: string, termNumber: number, kind: 'test' | 'final', seq: number): number | null => {
    const key = scoreKey(studentId, termNumber, kind, seq);
    if (isEditing && key in draft) {
      const parsed = parseScoreInput(draft[key]);
      return parsed.ok ? parsed.value : null;
    }
    return scoreIndex.get(key) ?? null;
  };

  const termAverageOf = (studentId: string, termNumber: number): number | null => {
    const count = testCounts?.[termNumber] ?? 1;
    const tests = Array.from({ length: count }, (_, i) => valueOf(studentId, termNumber, 'test', i + 1));
    return termAverage(tests, valueOf(studentId, termNumber, 'final', 1));
  };

  // A student is missing a score when any test or the final of the shown term is still empty.
  const isMissing = (studentId: string) =>
    !!term && (testSeqs.some(seq => valueOf(studentId, term, 'test', seq) === null) || valueOf(studentId, term, 'final', 1) === null);
  const missingCount = term ? classStudents.filter(student => isMissing(student.id)).length : 0;

  const startEditing = () => {
    if (!term || !classStudents.length) return;
    const next: Record<string, string> = {};
    for (const student of classStudents) {
      for (const seq of testSeqs) {
        const key = scoreKey(student.id, term, 'test', seq);
        next[key] = scoreIndex.has(key) ? String(scoreIndex.get(key)) : '';
      }
      const finalKey = scoreKey(student.id, term, 'final', 1);
      next[finalKey] = scoreIndex.has(finalKey) ? String(scoreIndex.get(finalKey)) : '';
    }
    setDraft(next);
    setIsEditing(true);
  };

  const invalidKeys = useMemo(
    () => new Set(Object.entries(draft).filter(([, text]) => !parseScoreInput(text).ok).map(([key]) => key)),
    [draft]
  );

  const handleSave = () => {
    if (!term) return;
    if (invalidKeys.size > 0) {
      toast.error('Có điểm không hợp lệ. Điểm phải từ 0 đến 10.');
      return;
    }

    // Only the scores that changed are sent.
    const changes: ScoreChange[] = [];
    for (const student of classStudents) {
      const cells: Array<{ kind: 'test' | 'final'; seq: number }> = [
        ...testSeqs.map(seq => ({ kind: 'test' as const, seq })),
        { kind: 'final', seq: 1 },
      ];
      for (const cell of cells) {
        const key = scoreKey(student.id, term, cell.kind, cell.seq);
        const parsed = parseScoreInput(draft[key] ?? '');
        if (!parsed.ok) continue;
        const saved = scoreIndex.get(key) ?? null;
        if (parsed.value !== saved) {
          changes.push({ student_id: student.id, kind: cell.kind, seq: cell.seq, score: parsed.value });
        }
      }
    }

    if (changes.length === 0) {
      toast.info('Không có điểm nào thay đổi');
      setIsEditing(false);
      return;
    }

    saveScores.mutate({ term, changes }, { onSuccess: () => setIsEditing(false) });
  };

  const lastTestHasScores = (termNumber: number, count: number) =>
    classStudents.some(student => scoreIndex.has(scoreKey(student.id, termNumber, 'test', count)));

  const canAddTest = !!term && canManage && !isEditing && testCount < MAX_TESTS_PER_TERM && !setTestCount.isPending;
  const canRemoveTest =
    !!term && canManage && !isEditing && testCount > 1 && !lastTestHasScores(term, testCount) && !setTestCount.isPending;

  const averages = useMemo(
    () => classStudents.map(student => studentAverages(scoreIndex, student.id)),
    [classStudents, scoreIndex]
  );
  const classTerm1 = classAverage(averages.map(a => a.term1));
  const classTerm2 = classAverage(averages.map(a => a.term2));
  const classYear = classAverage(averages.map(a => a.year));
  const formatAverage = (value: number | null) => (value === null ? '-' : String(round1(value)));

  const isLoading = classesLoading || (!!selectedClass && (studentsLoading || scoresLoading || countsLoading));

  const renderCellInput = (studentId: string, termNumber: number, kind: 'test' | 'final', seq: number, label: string, studentName: string, wide = false) => {
    const key = scoreKey(studentId, termNumber, kind, seq);
    return (
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={`${studentName}: ${label}`}
        aria-invalid={invalidKeys.has(key)}
        className={cn(wide ? 'h-11 w-full text-center text-base' : 'mx-auto w-20 text-center', invalidKeys.has(key) && 'border-destructive focus-visible:ring-destructive')}
        value={draft[key] ?? ''}
        onChange={event => setDraft(current => ({ ...current, [key]: event.target.value }))}
      />
    );
  };

  return (
    <MainLayout
      title="Điểm số"
      subtitle="Nhập và xem điểm kiểm tra, điểm cuối kỳ theo học kỳ"
    >
      <div className="flex flex-col gap-6">
        {/* Class averages */}
        {selectedClass && (
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <StatTile label="ĐTB học kỳ 1" value={formatAverage(classTerm1)} icon={Star} />
            <StatTile label="ĐTB học kỳ 2" value={formatAverage(classTerm2)} icon={BookOpen} />
            <StatTile label="ĐTB cả năm" value={formatAverage(classYear)} icon={Award} />
          </div>
        )}

        {/* Selection (first on phones) */}
        <FilterBar className="max-md:order-first">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
              <div className="max-w-xs flex-1 space-y-2">
                <label htmlFor="scores-class" className="text-sm font-medium">Chọn lớp</label>
                <Select value={selectedClass} onValueChange={handleClassChange} disabled={isEditing}>
                  <SelectTrigger id="scores-class" >
                    <SelectValue placeholder="Chọn lớp để nhập điểm" />
                  </SelectTrigger>
                  <SelectContent>
                    {(classes || []).map(cls => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedClass && classStudents.length > 0 && (
                <>
                  <Tabs value={tab} onValueChange={value => setTab(value as Tab)}>
                    <TabsList >
                      <TabsTrigger value="1" disabled={isEditing}>Học kỳ 1</TabsTrigger>
                      <TabsTrigger value="2" disabled={isEditing}>Học kỳ 2</TabsTrigger>
                      <TabsTrigger value="year" disabled={isEditing}>Cả năm</TabsTrigger>
                    </TabsList>
                  </Tabs>

                  {term && (
                    <div className="flex flex-col gap-1">
                      <label className="flex h-10 cursor-pointer items-center gap-2 text-sm">
                        <Switch checked={onlyMissing} onCheckedChange={setOnlyMissing} />
                        Chỉ hiện em còn thiếu điểm
                      </label>
                    </div>
                  )}

                  {!canManage && <Badge variant="outline" className="self-center">Chỉ xem</Badge>}

                  {canManage && term && !(isMobile && isEditing) && (
                    <>
                      <Button
                        variant={isEditing ? 'outline' : 'default'}
                        onClick={() => (isEditing ? setIsEditing(false) : startEditing())}
                        
                        disabled={saveScores.isPending}
                      >
                        {isEditing ? 'Hủy' : 'Nhập điểm'}
                      </Button>
                      {isEditing && (
                        <Button
                          variant="success"
                          onClick={handleSave}
                          
                          disabled={saveScores.isPending || invalidKeys.size > 0}
                        >
                          {saveScores.isPending ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                          )}
                          Lưu điểm
                        </Button>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
        </FilterBar>

        {/* Scores */}
        {!selectedClass ? (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={Database}
              title="Chọn lớp để nhập điểm"
              description="Vui lòng chọn lớp học từ danh sách phía trên"
            />
          </Card>
        ) : isLoading ? (
          <div className="p-6"><ListSkeleton /></div>
        ) : classStudents.length === 0 ? (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={Users}
              title="Lớp chưa có đoàn viên"
              description="Vui lòng thêm đoàn viên vào lớp trước khi nhập điểm"
            />
          </Card>
        ) : (
          <Card variant="elevated">
            <CardHeader>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                    {term ? `Bảng điểm học kỳ ${term}` : 'Điểm trung bình cả năm'}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {term
                      ? isEditing
                        ? 'Đang nhập điểm. Để trống ô nào thì ô đó chưa có điểm.'
                        : missingCount === 0
                          ? `${testCount} bài kiểm tra và điểm cuối kỳ · Cả lớp đã đủ điểm`
                          : `${testCount} bài kiểm tra và điểm cuối kỳ · ${missingCount} em chưa đủ điểm`
                      : 'Trung bình học kỳ 1, học kỳ 2 và cả năm'}
                  </CardDescription>
                </div>
                {term && canManage && !isEditing && (
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!canAddTest}
                      onClick={() => setTestCount.mutate({ term, count: testCount + 1 })}
                      title={testCount >= MAX_TESTS_PER_TERM ? `Tối đa ${MAX_TESTS_PER_TERM} bài kiểm tra mỗi kỳ` : undefined}
                    >
                      <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                      Thêm bài kiểm tra
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!canRemoveTest}
                      onClick={() => setTestCount.mutate({ term, count: testCount - 1 })}
                      title={
                        testCount <= 1
                          ? 'Mỗi kỳ có ít nhất 1 bài kiểm tra'
                          : lastTestHasScores(term, testCount)
                            ? 'Cột cuối đã có điểm nên chưa bớt được'
                            : undefined
                      }
                    >
                      <Minus className="mr-1 h-4 w-4" aria-hidden="true" />
                      Bớt cột cuối
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isMobile ? (
                <ul className="divide-y">
                  {classStudents.map((student, index) => (!onlyMissing || isMissing(student.id)) && (
                    <li key={student.id} className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                        <p className="min-w-0 flex-1 font-medium text-foreground">{student.name}</p>
                        {term && (
                          <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                            ĐTB <ScoreBadge score={termAverageOf(student.id, term)} />
                          </span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 pl-9">
                        {term ? (
                          <>
                            {testSeqs.map(seq => (
                              <div key={seq} className="space-y-1">
                                <p className="text-xs text-muted-foreground">Kiểm tra {seq}</p>
                                {isEditing
                                  ? renderCellInput(student.id, term, 'test', seq, `Kiểm tra ${seq}`, student.name, true)
                                  : <ScoreBadge score={valueOf(student.id, term, 'test', seq)} />}
                              </div>
                            ))}
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Cuối kỳ</p>
                              {isEditing
                                ? renderCellInput(student.id, term, 'final', 1, 'Cuối kỳ', student.name, true)
                                : <ScoreBadge score={valueOf(student.id, term, 'final', 1)} />}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="space-y-1"><p className="text-xs text-muted-foreground">Học kỳ 1</p><ScoreBadge score={averages[index]?.term1 ?? null} /></div>
                            <div className="space-y-1"><p className="text-xs text-muted-foreground">Học kỳ 2</p><ScoreBadge score={averages[index]?.term2 ?? null} /></div>
                            <div className="space-y-1"><p className="text-xs text-muted-foreground">Cả năm</p><ScoreBadge score={averages[index]?.year ?? null} /></div>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
              <div className="overflow-x-auto">
                {term ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">STT</TableHead>
                        <TableHead>Họ và tên</TableHead>
                        {testSeqs.map(seq => (
                          <TableHead key={seq} className="text-center">Kiểm tra {seq}</TableHead>
                        ))}
                        <TableHead className="text-center">Cuối kỳ</TableHead>
                        <TableHead className="text-center">ĐTB kỳ {term}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {classStudents.map((student, index) => (!onlyMissing || isMissing(student.id)) && (
                        <TableRow key={student.id}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell className="font-medium">{student.name}</TableCell>
                          {testSeqs.map(seq => (
                            <TableCell key={seq} className="text-center">
                              {isEditing
                                ? renderCellInput(student.id, term, 'test', seq, `Kiểm tra ${seq}`, student.name)
                                : <ScoreBadge score={valueOf(student.id, term, 'test', seq)} />}
                            </TableCell>
                          ))}
                          <TableCell className="text-center">
                            {isEditing
                              ? renderCellInput(student.id, term, 'final', 1, 'Cuối kỳ', student.name)
                              : <ScoreBadge score={valueOf(student.id, term, 'final', 1)} />}
                          </TableCell>
                          <TableCell className="text-center">
                            <ScoreBadge score={termAverageOf(student.id, term)} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">STT</TableHead>
                        <TableHead>Họ và tên</TableHead>
                        <TableHead className="text-center">ĐTB học kỳ 1</TableHead>
                        <TableHead className="text-center">ĐTB học kỳ 2</TableHead>
                        <TableHead className="text-center">ĐTB cả năm</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {classStudents.map((student, index) => (!onlyMissing || isMissing(student.id)) && (
                        <TableRow key={student.id}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell className="font-medium">{student.name}</TableCell>
                          <TableCell className="text-center"><ScoreBadge score={averages[index]?.term1 ?? null} /></TableCell>
                          <TableCell className="text-center"><ScoreBadge score={averages[index]?.term2 ?? null} /></TableCell>
                          <TableCell className="text-center"><ScoreBadge score={averages[index]?.year ?? null} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
              )}
              {term && (
                <p className="mt-4 text-xs text-muted-foreground">ĐTB kỳ = (trung bình các bài kiểm tra + điểm cuối kỳ) / 2</p>
              )}
            </CardContent>
          </Card>
        )}

        {isMobile && isEditing && canManage && term && (
          <MobileActionBar>
            <Button variant="outline" className="h-11 flex-1" onClick={() => setIsEditing(false)} disabled={saveScores.isPending}>
              Hủy
            </Button>
            <Button variant="success" className="h-11 flex-[2]" onClick={handleSave} disabled={saveScores.isPending || invalidKeys.size > 0}>
              {saveScores.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Lưu điểm
            </Button>
          </MobileActionBar>
        )}
      </div>
    </MainLayout>
  );
}
