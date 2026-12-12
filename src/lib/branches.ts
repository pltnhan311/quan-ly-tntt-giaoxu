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

// Badge colors per branch, shared by every page that shows a branch.
export const BRANCH_COLORS: Record<string, string> = {
  'Chiên Con': 'bg-pink-100 text-pink-800 border-pink-200',
  'Ấu Nhi': 'bg-green-100 text-green-800 border-green-200',
  'Thiếu Nhi': 'bg-blue-200 text-blue-900 border-blue-300',
  'Nghĩa Sĩ': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Hiệp Sĩ': 'bg-[#f3e5d8] text-[#8b5e3c] border-[#dfc2a5]',
  'Dự Trưởng': 'bg-red-100 text-red-800 border-red-200',
  'Huynh Trưởng': 'bg-red-100 text-red-800 border-yellow-400',
};

export const branchColor = (name: string | null | undefined) =>
  (name && BRANCH_COLORS[name]) || 'bg-gray-100 text-gray-800 border-gray-200';
