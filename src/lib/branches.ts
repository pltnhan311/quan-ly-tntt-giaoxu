// Display order of the branches (ngành), from the youngest to the oldest.
export const BRANCH_ORDER: Record<string, number> = {
  'Chiên Con': 1,
  'Ấu Nhi': 2,
  'Thiếu Nhi': 3,
  'Nghĩa Sĩ': 4,
  'Hiệp Sĩ': 5,
  'Dự Trưởng': 6,
};

export const branchRank = (name: string) => BRANCH_ORDER[name] ?? 99;

// Soft badge colors per branch, from the TNTT branch colors (Chiên hồng, Ấu xanh lá, Thiếu xanh dương,
// Nghĩa vàng, Hiệp nâu, Dự Trưởng đỏ): light background, darker text of the same hue.
export const BRANCH_COLORS: Record<string, string> = {
  'Chiên Con': 'bg-[hsl(328_80%_96%)] text-[hsl(328_70%_38%)] border-[hsl(328_70%_90%)]',
  'Ấu Nhi': 'bg-[hsl(128_45%_94%)] text-[hsl(128_55%_28%)] border-[hsl(128_40%_86%)]',
  'Thiếu Nhi': 'bg-[hsl(218_80%_96%)] text-[hsl(218_70%_40%)] border-[hsl(218_70%_90%)]',
  'Nghĩa Sĩ': 'bg-[hsl(45_95%_92%)] text-[hsl(38_80%_28%)] border-[hsl(45_85%_82%)]',
  'Hiệp Sĩ': 'bg-[hsl(28_45%_93%)] text-[hsl(26_55%_30%)] border-[hsl(28_40%_84%)]',
  'Dự Trưởng': 'bg-[hsl(4_75%_95%)] text-[hsl(4_65%_40%)] border-[hsl(4_65%_88%)]',
  'Huynh Trưởng': 'bg-[hsl(4_75%_95%)] text-[hsl(4_65%_40%)] border-[hsl(42_90%_70%)]',
};

export const branchColor = (name: string | null | undefined) =>
  (name && BRANCH_COLORS[name]) || 'bg-muted text-muted-foreground border-border';