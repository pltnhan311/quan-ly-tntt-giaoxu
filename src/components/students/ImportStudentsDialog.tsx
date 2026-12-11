import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Loader2, Download, AlertCircle } from 'lucide-react';
import {
  parseCSV,
  parseStudentRows,
  studentKey,
  StudentImportData,
  StudentImportRow,
} from '@/utils/csvUtils';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/fetchAll';
import { toast } from 'sonner';

const MAX_ROWS = 500;

type RowStatus =
  | { kind: 'valid' }
  | { kind: 'duplicate'; reason: string }
  | { kind: 'error'; reason: string };

interface ImportStudentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedClassId: string;
  selectedClassName: string;
  // Writes all students in one request. It throws if anything fails, so nothing is half-saved.
  onImport: (students: Array<StudentImportData & { class_id: string }>) => Promise<void>;
}

export function ImportStudentsDialog({
  open,
  onOpenChange,
  selectedClassId,
  selectedClassName,
  onImport,
}: ImportStudentsDialogProps) {
  const [rows, setRows] = useState<StudentImportRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Everyone already in the class, including students who left, to spot duplicates.
  const { data: existingStudents } = useQuery({
    queryKey: ['students-for-import', selectedClassId],
    enabled: open && !!selectedClassId,
    queryFn: () =>
      fetchAllRows((from, to) =>
        supabase
          .from('students')
          .select('name, birth_date, is_active')
          .eq('class_id', selectedClassId)
          .order('id')
          .range(from, to)
      ),
  });

  // Sort every row into: ready to import, duplicate (skipped), or error (skipped).
  const checkedRows = useMemo(() => {
    const existing = new Map<string, boolean>();
    (existingStudents ?? []).forEach(student => {
      existing.set(studentKey(student.name, student.birth_date), student.is_active);
    });

    const firstLineOfKey = new Map<string, number>();

    return rows.map((row): { row: StudentImportRow; status: RowStatus } => {
      if (row.error) {
        return { row, status: { kind: 'error', reason: row.error } };
      }

      const key = studentKey(row.name, row.birth_date);

      if (existing.has(key)) {
        return {
          row,
          status: {
            kind: 'duplicate',
            reason: existing.get(key) ? 'Đã có trong lớp' : 'Đã có trong lớp (đang nghỉ)',
          },
        };
      }

      const firstLine = firstLineOfKey.get(key);
      if (firstLine !== undefined) {
        return { row, status: { kind: 'duplicate', reason: `Trùng với dòng ${firstLine} trong file` } };
      }

      firstLineOfKey.set(key, row.line);
      return { row, status: { kind: 'valid' } };
    });
  }, [rows, existingStudents]);

  const validCount = checkedRows.filter(item => item.status.kind === 'valid').length;
  const duplicateCount = checkedRows.filter(item => item.status.kind === 'duplicate').length;
  const errorCount = checkedRows.filter(item => item.status.kind === 'error').length;

  const downloadStudentTemplate = () => {
    const template =
      'STT,Tên Thánh,Họ và Tên,Giới Tính,Ngày Sinh,Địa Chỉ,SĐT học viên,SĐT phụ huynh\n' +
      '1,Giuse,Nguyễn Văn A,Nam,15/05/2012,123 Đường ABC,0912345678,0901234567\n' +
      '2,Maria,Trần Thị B,Nữ,20/10/2012,456 Đường XYZ,,0987654321';
    const blob = new Blob(['\ufeff' + template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mau_danh_sach_hoc_vien.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setRows([]);
    setFileName('');
    setImportError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setImportError('');

    try {
      const content = await file.text();

      // A "�" means the file was not saved as UTF-8, so the accents would be wrong.
      if (content.includes('\uFFFD')) {
        setRows([]);
        toast.error('File không phải mã hóa UTF-8. Hãy lưu lại bằng "CSV UTF-8" rồi chọn lại.');
        return;
      }

      const parsed = parseStudentRows(parseCSV(content));

      if (parsed.length === 0) {
        setRows([]);
        toast.error('Không tìm thấy dòng dữ liệu nào trong file');
        return;
      }
      if (parsed.length > MAX_ROWS) {
        setRows([]);
        toast.error(`File có ${parsed.length} dòng. Mỗi lần chỉ nhập tối đa ${MAX_ROWS} đoàn viên.`);
        return;
      }

      setRows(parsed);
    } catch (error) {
      console.error('Error reading file:', error);
      setRows([]);
      toast.error('Lỗi khi đọc file CSV');
    }
  };

  const handleImport = async () => {
    if (!selectedClassId) {
      toast.error('Vui lòng chọn chi đoàn trước khi nhập');
      return;
    }

    const toImport = checkedRows
      .filter(item => item.status.kind === 'valid')
      .map(({ row }) => ({
        baptism_name: row.baptism_name,
        name: row.name,
        gender: row.gender!,
        birth_date: row.birth_date,
        address: row.address,
        phone: row.phone,
        parent_phone: row.parent_phone,
        class_id: selectedClassId,
      }));

    if (toImport.length === 0) return;

    setIsImporting(true);
    setImportError('');
    try {
      await onImport(toImport);

      const skipped = [
        duplicateCount > 0 ? `${duplicateCount} trùng` : '',
        errorCount > 0 ? `${errorCount} lỗi` : '',
      ].filter(Boolean);
      toast.success(
        `Đã thêm ${toImport.length} đoàn viên` + (skipped.length ? ` (bỏ qua ${skipped.join(', ')})` : '')
      );

      reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Import error:', error);
      setImportError(
        'Không thể nhập danh sách, chưa có đoàn viên nào được thêm. ' +
          (error instanceof Error ? error.message : '')
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Nhập danh sách đoàn viên</DialogTitle>
          <DialogDescription>
            Chọn file CSV có các cột: STT, Tên Thánh, Họ và Tên, Giới Tính, Ngày Sinh (dd/mm/yyyy), Địa Chỉ,
            và tùy chọn SĐT học viên, SĐT phụ huynh. Dòng đầu là tiêu đề. Tất cả đoàn viên được thêm vào chi đoàn đang chọn.
            Dòng trùng hoặc có lỗi sẽ được bỏ qua.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-1 flex-col gap-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
              id="csv-upload"
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-shrink-0">
              <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              Chọn file CSV
            </Button>
            <Button variant="ghost" onClick={downloadStudentTemplate} type="button">
              <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              Tải file mẫu
            </Button>
            {fileName && (
              <div className="flex flex-shrink-0 items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" aria-hidden="true" />
                {fileName}
              </div>
            )}
          </div>

          {rows.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="text-muted-foreground">
                Chi đoàn nhận: <span className="font-medium text-foreground">{selectedClassName || 'Chưa chọn'}</span>
              </span>
              <span className="font-medium text-success">{validCount} sẽ được thêm</span>
              {duplicateCount > 0 && <span className="font-medium text-warning-foreground">{duplicateCount} trùng, bỏ qua</span>}
              {errorCount > 0 && <span className="font-medium text-destructive">{errorCount} lỗi, bỏ qua</span>}
            </div>
          )}

          {rows.length > 0 ? (
            <div className="flex-1 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">Dòng</TableHead>
                    <TableHead>Tên Thánh</TableHead>
                    <TableHead>Họ và Tên</TableHead>
                    <TableHead>Giới tính</TableHead>
                    <TableHead>Ngày sinh</TableHead>
                    <TableHead>Địa chỉ</TableHead>
                    <TableHead>SĐT HV</TableHead>
                    <TableHead>SĐT phụ huynh</TableHead>
                    <TableHead>Kết quả</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {checkedRows.map(({ row, status }) => (
                    <TableRow key={row.line} className={status.kind === 'valid' ? '' : 'bg-muted/40'}>
                      <TableCell>{row.line}</TableCell>
                      <TableCell>{row.baptism_name || '-'}</TableCell>
                      <TableCell className="font-medium">{row.name || '-'}</TableCell>
                      <TableCell>
                        {row.gender ? (
                          <Badge variant={row.gender === 'male' ? 'default' : 'gold'}>
                            {row.gender === 'male' ? 'Nam' : 'Nữ'}
                          </Badge>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        {row.birth_date ? row.birth_date.split('-').reverse().join('/') : '-'}
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate">{row.address || '-'}</TableCell>
                      <TableCell>{row.phone || '-'}</TableCell>
                      <TableCell>{row.parent_phone || '-'}</TableCell>
                      <TableCell>
                        {status.kind === 'valid' && <Badge variant="present">Hợp lệ</Badge>}
                        {status.kind === 'duplicate' && (
                          <div className="space-y-1">
                            <Badge variant="late">Trùng</Badge>
                            <p className="text-xs text-muted-foreground">{status.reason}</p>
                          </div>
                        )}
                        {status.kind === 'error' && (
                          <div className="space-y-1">
                            <Badge variant="absent">Lỗi</Badge>
                            <p className="text-xs text-destructive">{status.reason}</p>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12">
              <FileText className="mb-4 h-12 w-12 text-muted-foreground" aria-hidden="true" />
              <p className="text-muted-foreground">Chọn file CSV để xem trước dữ liệu</p>
            </div>
          )}

          {importError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
              <p>{importError}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Hủy
          </Button>
          <Button onClick={handleImport} disabled={!selectedClassId || validCount === 0 || isImporting}>
            {isImporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Đang nhập...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
                Nhập {validCount} đoàn viên
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
