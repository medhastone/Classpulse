'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import {
  findDuplicateStudent,
  formatIndianPhone,
  generateNextStudentId,
  getTodayISO,
  isValidDateString,
  isValidIndianPhone,
} from '@/lib/validation';

interface StudentCsvImportModalProps {
  open: boolean;
  onClose: () => void;
}

interface ParsedCsvRow {
  rowNumber: number;
  fullName: string;
  parentName: string;
  parentPhone: string;
  classLevel: string;
  batchNameInput: string;
  matchedBatchId: string;
  matchedBatchName: string;
  admissionDate: string;
  rollNumber: string;
  isValid: boolean;
  errors: string[];
}

export function StudentCsvImportModal({ open, onClose }: StudentCsvImportModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import students from CSV"
      subtitle="Upload a CSV file or paste rows below to preview, check for errors or duplicates, and enroll students in bulk."
      maxWidthClass="max-w-3xl"
    >
      {open && <StudentCsvImportContent onClose={onClose} />}
    </Modal>
  );
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function StudentCsvImportContent({ onClose }: { onClose: () => void }) {
  const { institute, students, batches, importStudentsBulk } = useApp();

  const [csvText, setCsvText] = useState('');
  const [defaultBatchId, setDefaultBatchId] = useState(batches[0]?.id || '');
  const [importing, setImporting] = useState(false);

  const sampleBatchName1 = batches[0]?.name || 'Class 10 Science Morning';
  const sampleBatchName2 = batches[1]?.name || batches[0]?.name || 'Class 12 Maths Batch A';

  const sampleCsvContent = `Student Name,Parent Name,Parent Mobile,Class,Batch,Admission Date,Student ID
Siddharth Kulkarni,Mahesh Kulkarni,9822411092,Class 10,${sampleBatchName1},${getTodayISO()},
Tanvi Deshmukh,Rekha Deshmukh,+91 98235 67123,Class 12,${sampleBatchName2},${getTodayISO()},
Pranav Gokhale,Sanjay Gokhale,9765109834,Class 10,${sampleBatchName1},${getTodayISO()},`;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      setCsvText(content);
    };
    reader.readAsText(file);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([sampleCsvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'classpulse_students_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parsedRows = useMemo<ParsedCsvRow[]>(() => {
    const rawLines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return [];

    // Check if first row is a header
    const firstCols = parseCsvLine(rawLines[0]).map((c) => c.toLowerCase());
    const hasHeader =
      firstCols.some((c) => c.includes('student') || c.includes('name')) &&
      firstCols.some((c) => c.includes('mobile') || c.includes('phone') || c.includes('parent'));

    const dataLines = hasHeader ? rawLines.slice(1) : rawLines;
    const runningRollNumbers = students.map((s) => s.rollNumber);
    const runningCandidates = students.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      rollNumber: s.rollNumber,
      parentPhone: s.parentPhone,
    }));

    return dataLines.map((line, idx) => {
      const cols = parseCsvLine(line);
      const fullName = cols[0] || '';
      const parentName = cols[1] || '';
      const parentPhone = cols[2] || '';
      const classLevelInput = cols[3] || '';
      const batchNameInput = cols[4] || '';
      const admissionDateInput = cols[5] || getTodayISO();
      const customRollInput = cols[6] || '';

      const errors: string[] = [];

      if (fullName.length < 2) {
        errors.push('Student name is too short');
      }
      if (parentName.length < 2) {
        errors.push('Parent name is required');
      }
      if (!isValidIndianPhone(parentPhone)) {
        errors.push('Invalid 10-digit Indian mobile number');
      }

      // Match batch by name or fallback to defaultBatchId
      const matchedBatch =
        batches.find(
          (b) =>
            b.name.toLowerCase() === batchNameInput.toLowerCase() ||
            (batchNameInput.length >= 3 &&
              b.name.toLowerCase().includes(batchNameInput.toLowerCase()))
        ) || batches.find((b) => b.id === defaultBatchId);

      if (!matchedBatch) {
        errors.push('No matching batch found');
      }

      const admissionDate = isValidDateString(admissionDateInput)
        ? admissionDateInput
        : getTodayISO();
      if (cols[5] && !isValidDateString(cols[5])) {
        errors.push('Admission date must be YYYY-MM-DD');
      }

      const rollNumber =
        customRollInput ||
        generateNextStudentId(runningRollNumbers, institute?.name || 'ClassPulse');

      const dup = findDuplicateStudent(runningCandidates, {
        fullName,
        rollNumber,
        parentPhone,
      });

      if (dup.isDuplicate) {
        errors.push(dup.reason || 'Duplicate student record');
      }

      // Reserve this rollNumber and candidate so subsequent rows in the same CSV also get unique IDs & duplicate checks
      runningRollNumbers.push(rollNumber);
      if (errors.length === 0) {
        runningCandidates.push({
          id: `csv_${idx}`,
          fullName,
          rollNumber,
          parentPhone,
        });
      }

      return {
        rowNumber: idx + 1,
        fullName,
        parentName,
        parentPhone: isValidIndianPhone(parentPhone) ? formatIndianPhone(parentPhone) : parentPhone,
        classLevel: classLevelInput || matchedBatch?.classLevel || 'Class 10',
        batchNameInput,
        matchedBatchId: matchedBatch?.id || '',
        matchedBatchName: matchedBatch?.name || 'Unassigned',
        admissionDate,
        rollNumber,
        isValid: errors.length === 0,
        errors,
      };
    });
  }, [csvText, students, batches, defaultBatchId, institute?.name]);

  const validRows = useMemo(() => parsedRows.filter((r) => r.isValid), [parsedRows]);
  const errorRows = useMemo(() => parsedRows.filter((r) => !r.isValid), [parsedRows]);

  const handleImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    await importStudentsBulk(
      validRows.map((r) => ({
        fullName: r.fullName,
        rollNumber: r.rollNumber,
        classLevel: r.classLevel,
        batchId: r.matchedBatchId,
        parentName: r.parentName,
        parentPhone: r.parentPhone,
        admissionDate: r.admissionDate,
        status: 'active',
      }))
    );
    setImporting(false);
    onClose();
  };

  return (
    <div className="space-y-4">
      {/* Top Helper Bar */}
      <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF]">
            CSV columns: Student Name, Parent Name, Parent Mobile, Class, Batch, Admission Date
          </p>
          <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
            Student IDs are generated automatically if left blank. Indian 10-digit mobile numbers are validated.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCsvText(sampleCsvContent)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE3D6] dark:border-[#25342C] bg-[#ECF5F0] dark:bg-[#1B2721] px-3 py-2 text-xs font-medium text-[#1E5C3D] dark:text-[#63C794] hover:bg-[#DCEEE3] min-h-[36px]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load sample rows
          </button>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[36px]"
          >
            <Download className="h-3.5 w-3.5" />
            Template CSV
          </button>
        </div>
      </div>

      {/* File Upload + Default Batch Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Upload .csv file
          </label>
          <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBE3D6] dark:border-[#25342C] bg-[#FAFBF9] dark:bg-[#101714] px-4 py-2.5 text-xs font-medium text-[#26734D] dark:text-[#63C794] cursor-pointer hover:bg-[#ECF5F0]/50 min-h-[44px]">
            <Upload className="h-4 w-4" />
            <span>Choose CSV file from device</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Default batch (used if batch column is blank)
          </label>
          <select
            value={defaultBatchId}
            onChange={(e) => setDefaultBatchId(e.target.value)}
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.classLevel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Paste CSV Textarea */}
      <div>
        <label className="block text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
          Or paste CSV rows directly
        </label>
        <textarea
          rows={4}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="Aarav Sharma, Sunita Sharma, 9822177412, Class 10, Class 10 Science Morning, 2026-06-15"
          className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3 font-mono text-xs text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
        />
      </div>

      {/* Preview & Error Checking Table */}
      {parsedRows.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              <FileSpreadsheet className="h-4 w-4 text-[#26734D]" />
              <span>Preview &amp; validation ({parsedRows.length} rows detected)</span>
            </div>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#1E7A4C] dark:text-[#4BC485]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {validRows.length} ready to import
              </span>
              {errorRows.length > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-[#C4332B] dark:text-[#F0726B]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errorRows.length} with errors
                </span>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto rounded-xl border border-[#E2E7E4] dark:border-[#25342C]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFBF9] dark:bg-[#101714] border-b border-[#E2E7E4] dark:border-[#25342C] text-[#55655C] dark:text-[#9EB0A6]">
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Student &amp; ID</th>
                  <th className="px-3 py-2.5">Parent &amp; Mobile</th>
                  <th className="px-3 py-2.5">Batch</th>
                  <th className="px-3 py-2.5">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
                {parsedRows.map((row) => (
                  <tr
                    key={row.rowNumber}
                    className={
                      row.isValid
                        ? 'bg-white dark:bg-[#17211C]'
                        : 'bg-red-50/60 dark:bg-red-950/25'
                    }
                  >
                    <td className="px-3 py-2.5 text-[#55655C] tabular-nums">{row.rowNumber}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {row.fullName || '—'}
                      </p>
                      <p className="font-mono text-[11px] text-[#55655C] dark:text-[#9EB0A6]">
                        {row.rollNumber} · {row.classLevel}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-[#202B25] dark:text-[#EDF3EF]">{row.parentName || '—'}</p>
                      <p className="text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                        {row.parentPhone || '—'}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-[#202B25] dark:text-[#EDF3EF]">
                      {row.matchedBatchName}
                    </td>
                    <td className="px-3 py-2.5">
                      {row.isValid ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E7A4C] dark:text-[#4BC485]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          Ready
                        </span>
                      ) : (
                        <div className="text-[#C4332B] dark:text-[#F0726B] space-y-0.5">
                          {row.errors.map((err, i) => (
                            <p key={i} className="flex items-center gap-1">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>{err}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-4 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C] min-h-[44px]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={importing || validRows.length === 0}
          onClick={handleImport}
          className="inline-flex items-center gap-2 rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 min-h-[44px]"
        >
          <Upload className="h-4 w-4" />
          {importing
            ? 'Importing...'
            : validRows.length > 0
              ? `Import ${validRows.length} valid student${validRows.length > 1 ? 's' : ''}`
              : 'Import students'}
        </button>
      </div>
    </div>
  );
}
