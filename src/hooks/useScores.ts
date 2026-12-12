import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { fetchAllRows } from '@/lib/fetchAll';
import { toast } from 'sonner';
import { DEFAULT_TEST_COUNT, type ScoreKind, type ScoreRecord } from '@/lib/scoring';

// All scores of one class (both terms).
export function useClassScores(classId?: string) {
  return useQuery({
    queryKey: ['scores', classId],
    enabled: !!classId,
    queryFn: async (): Promise<ScoreRecord[]> => {
      const rows = await fetchAllRows((from, to) =>
        supabase
          .from('scores')
          .select('student_id, term, kind, seq, score')
          .eq('class_id', classId!)
          .order('id')
          .range(from, to)
      );
      return rows.map(row => ({ ...row, score: Number(row.score) }));
    },
  });
}

// How many tests a class has in each term. Terms that were never set have 1.
export function useClassTestCounts(classId?: string) {
  return useQuery({
    queryKey: ['class-term-settings', classId],
    enabled: !!classId,
    queryFn: async (): Promise<Record<number, number>> => {
      const { data, error } = await supabase
        .from('class_term_settings')
        .select('term, test_count')
        .eq('class_id', classId!);

      if (error) throw error;

      const counts: Record<number, number> = { 1: DEFAULT_TEST_COUNT, 2: DEFAULT_TEST_COUNT };
      for (const row of data ?? []) {
        counts[row.term] = row.test_count;
      }
      return counts;
    },
  });
}

export interface ScoreChange {
  student_id: string;
  kind: ScoreKind;
  seq: number;
  // null clears the score
  score: number | null;
}

// Saves the changed scores of one term in one go (all of them or none).
export function useSaveClassScores(classId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ term, changes }: { term: number; changes: ScoreChange[] }) => {
      const { error } = await supabase.rpc('save_class_scores', {
        p_class_id: classId!,
        p_term: term,
        p_changes: changes as unknown as Json,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scores'] });
      toast.success('Lưu điểm thành công!');
    },
    onError: (error: Error) => {
      console.error('Error saving scores:', error);
      toast.error('Không thể lưu điểm: ' + error.message);
    },
  });
}

// Adds or removes a test column of a class in a term. The database refuses to drop a column
// that already has scores.
export function useSetTestCount(classId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ term, count }: { term: number; count: number }) => {
      const { error } = await supabase.rpc('set_class_test_count', {
        p_class_id: classId!,
        p_term: term,
        p_test_count: count,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['class-term-settings'] });
    },
    onError: (error: Error) => {
      console.error('Error changing test count:', error);
      toast.error(error.message || 'Không thể đổi số bài kiểm tra');
    },
  });
}
