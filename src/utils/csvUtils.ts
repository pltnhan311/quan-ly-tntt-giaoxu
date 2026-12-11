import { format, startOfMonth, endOfMonth, eachWeekOfInterval, isSameMonth } from 'date-fns';

// One student row read from an import file, with the problem (if any) found in it.
export interface StudentImportRow {
  // Position in the file, counting the header as 1, so a message can say "dòng 7".
  line: number;
  baptism_name: string;
  name: string;
  gender: 'male' | 'female' | null;
  // YYYY-MM-DD, or '' when the date could not be read.
  birth_date: string;
  address: string;
  error: string | null;
}

// What is written to the database for one imported student.
export interface StudentImportData {
  baptism_name: string;
  name: string;
  gender: 'male' | 'female';
  birth_date: string;
  address: string;
}

// Parse CSV content into rows of cells. Handles quoted cells (with commas, doubled quotes and
// line breaks inside), Windows line endings, a UTF-8 BOM, and files saved with ";" as the
// separator (what Excel does in some regional settings).
export function parseCSV(content: string): string[][] {
  const text = content.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some(value => value !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      endCell();
    } else if (char === '\n') {
      endRow();
    } else if (char !== '\r') {
      cell += char;
    }
  }
  if (cell !== '' || row.length > 0) endRow();

  return rows;
}

// Read a birth date written as DD/MM/YYYY, DD.MM.YYYY or DD-MM-YYYY and return YYYY-MM-DD.
// Returns null when it is not a real date (31/02/2012), is in the future, or has no 4-digit year.
export function parseBirthDate(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  const isRealDate =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  if (!isRealDate || year < 1900 || date > new Date()) return null;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Nam / Nữ (and a few common spellings). Anything else is not guessed.
export function parseGenderStrict(value: string): 'male' | 'female' | null {
  const normalized = value.trim().toLowerCase();
  if (['nam', 'male', 'm'].includes(normalized)) return 'male';
  if (['nữ', 'nu', 'nư', 'female', 'f'].includes(normalized)) return 'female';
  return null;
}

// Turn the rows of a student file into checked rows. The first row is the header.
// Columns: STT, Tên Thánh, Họ và Tên, Giới Tính, Ngày Sinh, Địa Chỉ.
export function parseStudentRows(rows: string[][]): StudentImportRow[] {
  return rows.slice(1).map((row, index) => {
    const name = (row[2] || '').trim();
    const genderText = (row[3] || '').trim();
    const gender = parseGenderStrict(genderText);
    const birthDate = parseBirthDate(row[4] || '');

    let error: string | null = null;
    if (!name) {
      error = 'Thiếu họ và tên';
    } else if (!gender) {
      error = genderText ? `Giới tính "${genderText}" không hợp lệ (cần Nam hoặc Nữ)` : 'Thiếu giới tính (Nam hoặc Nữ)';
    } else if (!birthDate) {
      error = row[4]?.trim()
        ? `Ngày sinh "${row[4].trim()}" không hợp lệ (cần dd/mm/yyyy)`
        : 'Thiếu ngày sinh (dd/mm/yyyy)';
    }

    return {
      line: index + 2,
      baptism_name: (row[1] || '').trim(),
      name,
      gender,
      birth_date: birthDate ?? '',
      address: (row[5] || '').trim(),
      error,
    };
  });
}

// Two students count as the same person when name and birth date match, ignoring case and
// extra spaces. Used to catch duplicates when importing.
export function studentKey(name: string, birthDate: string): string {
  return `${name.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()}|${birthDate}`;
}
// Generate CSV content for students export
export function generateStudentCSV(students: Array<{
  baptism_name: string | null;
  name: string;
  gender: 'male' | 'female';
  birth_date: string;
  address: string | null;
  class_name: string;
}>): string {
  const header = 'STT,Tên Thánh,Họ và Tên,Giới Tính,Ngày Sinh,Địa Chỉ,Lớp';
  
  const rows = students.map((student, index) => {
    const birthDate = new Date(student.birth_date);
    const formattedDate = format(birthDate, 'dd.MM.yyyy');
    const gender = student.gender === 'female' ? 'Nữ' : 'Nam';
    
    return [
      index + 1,
      student.baptism_name || '',
      student.name,
      gender,
      formattedDate,
      student.address || '',
      student.class_name
    ].map(cell => {
      const str = String(cell);
      // Escape commas and quotes
      if (str.includes(',') || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',');
  });
  
  return [header, ...rows].join('\n');
}

// Generate CSV content for catechist export
export function generateCatechistCSV(catechists: Array<{
  name: string;
  baptism_name: string | null;
  email: string | null;
  phone: string | null;
  class_names: string;
}>): string {
  const header = 'STT,Họ và Tên,Tên Thánh,Email,Số điện thoại,Lớp phụ trách';
  const rows = catechists.map((catechist, index) => [
    index + 1,
    catechist.name,
    catechist.baptism_name || '',
    catechist.email || '',
    catechist.phone || '',
    catechist.class_names,
  ].map(cell => {
    const str = String(cell);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }).join(','));

  return [header, ...rows].join('\n');
}

// Get weeks in a month with their Sunday dates
export function getWeeksInMonth(year: number, month: number): Date[] {
  const start = startOfMonth(new Date(year, month));
  const end = endOfMonth(new Date(year, month));
  
  const weeks = eachWeekOfInterval({ start, end }, { weekStartsOn: 0 });
  
  // Filter to only include Sundays that fall within the month
  return weeks.filter(sunday => {
    return isSameMonth(sunday, start);
  });
}

// Generate attendance report CSV (TL + GL only, no ĐIỂM column)
export function generateAttendanceReportCSV(
  students: Array<{
    id: string;
    baptism_name: string | null;
    name: string;
  }>,
  attendanceRecords: Array<{
    student_id: string;
    date: string;
    status: string;
  }>,
  massRecords: Array<{
    student_id: string;
    date: string;
    attended: boolean;
  }>,
  year: number,
  month: number,
  className: string
): string {
  const sundays = getWeeksInMonth(year, month);
  const monthName = format(new Date(year, month), 'MM/yyyy');
  
  // Build header
  const header = `BẢNG ĐIỂM DANH\nTHÁNG ${monthName}\nLớp: ${className}\n\n`;
  
  // Column headers - only TL and GL
  const columnHeaders = ['TT', 'Tên Thánh', 'Họ và Tên'];
  sundays.forEach((sunday, index) => {
    const sundayLabel = `CN${index + 1}: ${format(sunday, 'dd/MM')}`;
    columnHeaders.push(sundayLabel);
    columnHeaders.push(''); // For GL column
  });
  
  // Sub-headers - only TL and GL (no ĐIỂM)
  const subHeaders = ['', '', ''];
  sundays.forEach(() => {
    subHeaders.push('TL');
    subHeaders.push('GL');
  });
  
  // Build data rows
  const dataRows = students.map((student, index) => {
    const row = [
      String(index + 1),
      student.baptism_name || '',
      student.name
    ];
    
    sundays.forEach(sunday => {
      const sundayStr = format(sunday, 'yyyy-MM-dd');
      
      // TL (Thánh lễ) - Mass attendance
      const massRecord = massRecords.find(
        r => r.student_id === student.id && r.date === sundayStr
      );
      row.push(massRecord ? (massRecord.attended ? 'x' : '') : '');
      
      // GL (Giáo lý) - Catechism attendance
      const attendRecord = attendanceRecords.find(
        r => r.student_id === student.id && r.date === sundayStr
      );
      row.push(attendRecord ? (attendRecord.status === 'present' || attendRecord.status === 'late' ? 'x' : attendRecord.status === 'excused' ? 'p' : '') : '');
    });
    
    return row;
  });
  
  // Combine all rows
  const csvContent = [
    columnHeaders.join(','),
    subHeaders.join(','),
    ...dataRows.map(row => row.map(cell => {
      const str = String(cell);
      if (str.includes(',') || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(','))
  ].join('\n');
  
  return header + csvContent;
}

// Download CSV file
export function downloadCSV(content: string, filename: string) {
  // Add BOM for Excel UTF-8 compatibility
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
