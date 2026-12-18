import { useState, useRef, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeForSearch } from '@/lib/search';
import { branchRank } from '@/lib/branches';
import { MainLayout } from '@/components/layout/MainLayout';
import { FilterBar } from '@/components/common/FilterBar';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useClasses } from '@/hooks/useClasses';
import { useLearningMaterials, useUploadMaterial, useDeleteMaterial, useMaterialTargetClasses, LearningMaterial } from '@/hooks/useLearningMaterials';
import { useBranches, useMyBranch } from '@/hooks/useBranches';
import { useActiveAcademicYear } from '@/hooks/useAcademicYears';
import { useAuth } from '@/contexts/AuthContext';
import { useCatechists } from '@/hooks/useCatechists';
import { Upload, FileText, Download, Calendar, User, Plus, Loader2, Trash2, X, GitBranch, Search } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Materials() {
  const { userRole, user } = useAuth();
  const { data: activeYear } = useActiveAcademicYear();
  const { data: classes, isLoading: classesLoading } = useClasses();
  const { data: branches } = useBranches(activeYear?.id);
  const { data: catechists } = useCatechists();
  const { data: myBranch } = useMyBranch();
  const { data: targetClasses } = useMaterialTargetClasses();
  const classNameById = new Map((targetClasses ?? []).map(cls => [cls.id, cls.name]));

  // Upload scope: 'class', 'branch', or 'all' (Chung)
  const [uploadScope, setUploadScope] = useState<'class' | 'branch' | 'chung'>('branch');

  useEffect(() => {
    if (userRole === 'glv') {
      setUploadScope('class');
    } else if (userRole === 'admin' || userRole === 'truong_nganh') {
      setUploadScope('branch');
    }
  }, [userRole]);

  const currentCatechist = catechists?.find(c => c.user_id === user?.id);
  const taughtClassIds = (classes || [])
    .filter(cls => cls.class_catechists?.some(cc => cc.catechists?.id === currentCatechist?.id))
    .map(cls => cls.id);

  const viewableClasses = (classes || []).filter(cls => {
    if (userRole === 'admin') return true;
    if (userRole === 'truong_nganh') return cls.branch_id === myBranch?.id || taughtClassIds.includes(cls.id);
    if (userRole === 'glv') return taughtClassIds.includes(cls.id);
    return false;
  });

  // Every staff member may upload to any class.
  const uploadableClasses = targetClasses ?? [];

  // Admins delete anything, everyone else only their own uploads.
  const canDeleteMaterial = (material: LearningMaterial) =>
    userRole === 'admin' || (!!user && material.uploaded_by === user.id);

  // Branch filter: 'all', 'chung' (materials for everyone) or a branch name. Names, not ids,
  // so materials from earlier years still match their branch.
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const branchNameByClassId = useMemo(
    () => new Map((targetClasses ?? []).map(cls => [cls.id, cls.branch_name])),
    [targetClasses],
  );
  const branchNames = useMemo(
    () => [...new Set((branches ?? []).map(branch => branch.name))].sort((a, b) => branchRank(a) - branchRank(b)),
    [branches],
  );
  const filterClasses = selectedBranch === 'all'
    ? viewableClasses
    : viewableClasses.filter(cls => branchNameByClassId.get(cls.id) === selectedBranch);

  // Links from the class page pass ?classId=.
  const [searchParams] = useSearchParams();
  const [selectedClass, setSelectedClass] = useState<string>(() => searchParams.get('classId') || 'all');
  const { data: allMaterials, isLoading: materialsLoading } = useLearningMaterials(selectedClass);
  // Search by title, description or file name, ignoring accents.
  const [searchQuery, setSearchQuery] = useState('');
  const materials = useMemo(() => {
    const query = normalizeForSearch(searchQuery);
    return (allMaterials ?? []).filter(material => {
      if (selectedBranch === 'chung') {
        if (material.branch_id || material.class_id) return false;
      } else if (selectedBranch !== 'all') {
        const name = material.branches?.name ?? (material.class_id ? branchNameByClassId.get(material.class_id) : null);
        if (name !== selectedBranch) return false;
      }
      return !query || normalizeForSearch([material.title, material.description, material.file_name].filter(Boolean).join(' ')).includes(query);
    });
  }, [allMaterials, searchQuery, selectedBranch, branchNameByClassId]);
  const isFiltering = !!searchQuery.trim() || selectedBranch !== 'all';
  const uploadMutation = useUploadMaterial();
  const deleteMutation = useDeleteMaterial();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LearningMaterial | null>(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [week, setWeek] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setClassId('');
    setBranchId('');
    setWeek('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
        'application/msword' // .doc (legacy)
      ];
      const allowedExtensions = ['.pdf', '.docx', '.doc'];
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExt)) {
        toast.error('Chỉ hỗ trợ file PDF và Word (DOCX)');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File quá lớn (tối đa 10MB)');
        return;
      }
      setSelectedFile(file);
      // Suggest the file name (without extension) as the title.
      setTitle((current) => current.trim() ? current : file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleUpload = async () => {
    if (!title.trim() || !selectedFile) {
      toast.error('Vui lòng điền tiêu đề và chọn file');
      return;
    }

    const targetBranchId = branchId;
    if (uploadScope === 'branch') {
      if (!targetBranchId) {
        toast.error('Vui lòng chọn ngành');
        return;
      }
    }

    if (uploadScope === 'class' && !classId) {
      toast.error('Vui lòng chọn chi đoàn');
      return;
    }

    await uploadMutation.mutateAsync({
      file: selectedFile,
      title: title.trim(),
      description: description.trim() || undefined,
      classId: uploadScope === 'class' ? classId : null,
      branchId: uploadScope === 'branch' ? targetBranchId : null,
      week: week ? parseInt(week) : undefined,
    });

    resetForm();
    setIsDialogOpen(false);
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteMutation.mutateAsync(deleteTarget);
      setDeleteTarget(null);
    }
  };

  const handleDownload = async (material: LearningMaterial) => {
    if (!material.file_url) {
      toast.error('Không tìm thấy file');
      return;
    }

    try {
      toast.loading('Đang tải xuống...', { id: 'download' });
      
      const response = await fetch(material.file_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      // Keep the original file name. Older records without one fall back to the title.
      const fallbackExt = material.file_type === 'docx' ? '.docx' : '.pdf';
      const link = document.createElement('a');
      link.href = url;
      link.download = material.file_name || (material.title + fallbackExt);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Tải xuống thành công!', { id: 'download' });
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Lỗi tải xuống. Thử lại sau.', { id: 'download' });
    }
  };

  const isLoading = classesLoading || materialsLoading;

  return (
    <MainLayout 
      title="Tài liệu" 
      subtitle="Upload và quản lý tài liệu học tập"
    >
      <div className="space-y-6">
        {/* Filters */}
        <FilterBar>
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <Select value={selectedBranch} onValueChange={value => { setSelectedBranch(value); setSelectedClass('all'); }}>
                <SelectTrigger className="w-full sm:w-[180px]" aria-label="Lọc theo ngành">
                  <SelectValue placeholder="Tất cả ngành" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả ngành</SelectItem>
                  {branchNames.map(name => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                  <SelectItem value="chung">Chung</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedClass} onValueChange={setSelectedClass} disabled={selectedBranch === 'chung'}>
                <SelectTrigger className="w-full sm:w-[180px]" aria-label="Lọc theo lớp">
                  <SelectValue placeholder="Chọn lớp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả lớp</SelectItem>
                  {filterClasses.map(cls => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative w-full sm:w-[260px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  aria-label="Tìm tài liệu"
                  placeholder="Tìm theo tên tài liệu..."
                  value={searchQuery}
                  onChange={event => setSearchQuery(event.target.value)}
                  className="pl-10"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {materials?.length || 0} tài liệu
              </p>
            </div>
            {(userRole === 'admin' || userRole === 'glv' || userRole === 'truong_nganh') && (
              <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogTrigger asChild>
                  <Button >
                    <Upload className="mr-2 h-4 w-4" />
                    Upload tài liệu
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
                  <DialogHeader>
                    <DialogTitle>Upload tài liệu mới</DialogTitle>
                    <DialogDescription>
                      Upload file PDF hoặc Word (DOCX) giáo án cho lớp học.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Tiêu đề *</Label>
                      <Input
                        id="title"
                        placeholder="VD: Bài 4: Mười Điều Răn"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>
                    {/* Upload scope */}
                    {userRole && (
                      <div className="space-y-2">
                        <Label>Phạm vi tài liệu *</Label>
                        <Select value={uploadScope} onValueChange={(v: any) => { setUploadScope(v); setClassId(''); setBranchId(''); }}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="chung">Chung (toàn giáo xứ)</SelectItem>
                            <SelectItem value="branch">Theo Ngành</SelectItem>
                            {uploadableClasses.length > 0 && <SelectItem value="class">Theo Chi đoàn</SelectItem>}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {uploadScope === 'branch' && (
                      <div className="space-y-2">
                        <Label htmlFor="branchIdUpload">Ngành *</Label>
                        <Select value={branchId} onValueChange={setBranchId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn ngành" />
                            </SelectTrigger>
                            <SelectContent>
                              {(branches || []).map(branch => (
                                <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                      </div>
                    )}
                    {uploadScope === 'class' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="classId">Chi đoàn *</Label>
                          <Select value={classId} onValueChange={setClassId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn chi đoàn" />
                            </SelectTrigger>
                            <SelectContent>
                              {uploadableClasses.map(cls => (
                                <SelectItem key={cls.id} value={cls.id}>
                                  {cls.branch_name ? cls.name + ' - ' + cls.branch_name : cls.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="week">Tuần</Label>
                          <Input
                            id="week"
                            type="number"
                            min="1"
                            placeholder="VD: 4"
                            value={week}
                            onChange={(e) => setWeek(e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="description">Mô tả</Label>
                      <Textarea
                        id="description"
                        placeholder="Mô tả nội dung tài liệu..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>File tài liệu *</Label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
                      >
                        {selectedFile ? (
                          <div className="flex items-center justify-center gap-2">
                            <FileText className="h-5 w-5" />
                            <span className="text-sm font-medium">{selectedFile.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                            </span>
                          </div>
                        ) : (
                          <>
                            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">
                              Kéo thả file PDF hoặc Word vào đây hoặc click để chọn
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Hỗ trợ file PDF và Word (DOCX), tối đa 10MB
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Hủy
                    </Button>
                    <Button 
                      onClick={handleUpload} 
                      disabled={uploadMutation.isPending || !title || !selectedFile}
                    >
                      {uploadMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang upload...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          Upload
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </FilterBar>

        {/* Content */}
        {isLoading ? (
          <div className="p-6"><ListSkeleton /></div>
        ) : materials && materials.length > 0 ? (
          <Card>
            <ul className="divide-y divide-border">
              {materials.map((material) => {
                const fileLabel = material.file_name;
                const showFileName = !!fileLabel && fileLabel.replace(/\.[^.]+$/, '') !== material.title;
                return (
                  <li
                    key={material.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-semibold">{material.title}</h3>
                        {showFileName && (
                          <p className="break-all text-xs text-muted-foreground">{fileLabel}</p>
                        )}
                        {material.description && (
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            {material.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                          {material.branches ? (
                            <Badge variant="secondary">
                              <GitBranch className="mr-1 h-3 w-3" aria-hidden="true" />
                              {material.branches.name}
                            </Badge>
                          ) : (material.classes || material.class_id) ? (
                            <Badge variant="secondary">
                              {material.classes?.name ?? classNameById.get(material.class_id ?? '') ?? 'Chi đoàn'}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Chung</Badge>
                          )}
                          {material.week && (
                            <Badge variant="outline">Tuần {material.week}</Badge>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {format(new Date(material.created_at), 'dd/MM/yyyy', { locale: vi })}
                          </span>
                          {material.uploader?.name && (
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" aria-hidden="true" />
                              {material.uploader.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2 self-end sm:self-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(material)}
                        disabled={!material.file_url}
                      >
                        <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                        Tải về
                      </Button>
                      {canDeleteMaterial(material) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeleteTarget(material)}
                          aria-label={`Xóa tài liệu ${material.title}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : isFiltering && (allMaterials?.length ?? 0) > 0 ? (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={Search}
              title="Không tìm thấy tài liệu"
              description='Thử từ khóa khác, hoặc chọn "Tất cả ngành" và "Tất cả lớp".'
            />
          </Card>
        ) : (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={FileText}
              title="Chưa có tài liệu"
              description="Upload tài liệu giáo án PDF hoặc Word để chia sẻ trong đội ngũ giáo lý viên"
              action={
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Upload tài liệu
                </Button>
              }
            />
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa tài liệu</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn xóa tài liệu "{deleteTarget?.title}"? 
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Xóa'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
