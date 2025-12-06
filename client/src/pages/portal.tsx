import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { differenceInYears, format } from 'date-fns';
import { FileUpload } from '@/components/FileUpload';
import type { Employee } from '@/components/EmployeeCard';
import { Button } from '@/components/ui/button';
import { RefreshCw, Trophy, ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import download from 'downloadjs';
import generatedImage from '@assets/generated_images/elegant_festive_celebration_background_with_golden_accents.png';
import { toast } from '@/hooks/use-toast';

export default function Portal() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const MAX_PER_CARD_ANNIV = 35;
  const MAX_PER_CARD_BDAY = 25;

  const handleDownloadImage = async () => {
    if (contentRef.current) {
      try {
        // Temporarily remove shadows and ensure solid background for cleaner image
        const dataUrl = await toPng(contentRef.current, {
          cacheBust: true,
          backgroundColor: '#fff',
          pixelRatio: 2
        });
        download(dataUrl, 'anniversary-milestones.png');
      } catch (err) {
        console.error('Failed to generate image', err);
      }
    }
  };

  const handleSendEmail = async () => {
    if (!contentRef.current || sendingEmail) return;
    setSendingEmail(true);
    try {
      const target = contentRef.current;
      const dataUrl = await toPng(target, {
        cacheBust: true,
        backgroundColor: '#fff',
        pixelRatio: 2,
      });

      await fetch('http://localhost:4000/send-email-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'rayhaanhowlader4@gmail.com',
          subject: 'Anniversary & Birthday Cards (PDF)',
          images: [dataUrl],
        }),
      });
      toast({
        title: 'Email sent successfully',
        description: 'PDF and inline images were emailed to rayhaanhowlader4@gmail.com',
      });
    } catch (err) {
      console.error('Failed to send email', err);
      toast({
        title: 'Email failed',
        description: 'Could not send the cards. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        let jsonData: any[] = [];

        if (file.name.endsWith('.csv')) {
          // Handle CSV files
          const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          jsonData = XLSX.utils.sheet_to_json(sheet);
        } else {
          // Handle XLSX files
          const workbook = XLSX.read(data, { type: 'array', cellDates: true });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          jsonData = XLSX.utils.sheet_to_json(sheet);
        }

        const parsedEmployees: Employee[] = jsonData.map((row: any) => ({
          Name: row['Name'] || row['name'],
          Department: row['Department'] || row['department'],
          DOB: new Date(row['DOB'] || row['dob']),
          DateOfJoining: new Date(row['DateOfJoining'] || row['dateofjoining']),
        })).filter(emp => !isNaN(emp.DateOfJoining.getTime())); // Filter invalid dates

        setEmployees(parsedEmployees);
      } catch (error) {
        console.error("Error parsing file:", error);
        // In a real app, show a toast error here
      } finally {
        setLoading(false);
      }
    };

    if (file.name.endsWith('.csv')) {
      reader.readAsBinaryString(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  // Group employees by years of service
  const anniversaries = employees.reduce((acc, emp) => {
    const years = differenceInYears(new Date(), new Date(emp.DateOfJoining));
    if (years >= 1) {
      if (!acc[years]) acc[years] = [];
      acc[years].push(emp);
    }
    return acc;
  }, {} as Record<number, Employee[]>);

  const sortedYears = Object.keys(anniversaries)
    .map(Number)
    .sort((a, b) => b - a); // Show highest years first

  // Birthdays today
  const today = useMemo(() => new Date(), []);
  const birthdaysToday = useMemo(
    () =>
      employees.filter((emp) => {
        const dob = new Date(emp.DOB);
        return dob.getMonth() === today.getMonth() && dob.getDate() === today.getDate();
      }),
    [employees, today],
  );

  // Pagination helper: chunk sections into pages of max size
  type Section = { title: string; subtitle?: string; employees: Employee[] };
  const paginateSections = (sections: Section[], pageLimit: number) => {
    const result: Section[][] = [];
    let current: Section[] = [];
    let remaining = pageLimit;

    sections.forEach((section) => {
      let idx = 0;
      while (idx < section.employees.length) {
        const take = Math.min(remaining, section.employees.length - idx);
        const slice = section.employees.slice(idx, idx + take);
        current.push({ ...section, employees: slice });
        remaining -= take;
        idx += take;

        if (remaining === 0) {
          result.push(current);
          current = [];
          remaining = pageLimit;
        }
      }
    });

    if (current.length > 0) {
      result.push(current);
    }

    return result;
  };

  const anniversarySections: Section[] = useMemo(
    () =>
      sortedYears.map((year) => ({
        title: `${year} Year${year > 1 ? 's' : ''}`,
        employees: anniversaries[year],
      })),
    [anniversaries, sortedYears],
  );

  const birthdaySections: Section[] = useMemo(
    () =>
      birthdaysToday.length
        ? [
            {
              title: 'Birthdays Today',
              subtitle: format(today, 'MMMM d'),
              employees: birthdaysToday,
            },
          ]
        : [],
    [birthdaysToday, today],
  );

  const anniversaryPages = useMemo(
    () => paginateSections(anniversarySections, MAX_PER_CARD_ANNIV),
    [anniversarySections],
  );
  const birthdayPages = useMemo(
    () => paginateSections(birthdaySections, MAX_PER_CARD_BDAY),
    [birthdaySections],
  );

  const totalAnniversaries = useMemo(
    () => Object.values(anniversaries).reduce((sum, list) => sum + list.length, 0),
    [anniversaries],
  );
  const totalBirthdays = birthdaysToday.length;

  return (
    <div className="min-h-screen bg-background relative selection:bg-primary/20 overflow-x-hidden">
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-0 opacity-100 pointer-events-none"
        style={{
          backgroundImage: `url(${generatedImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      
      {/* Gradient Overlay for readability */}
      <div className="fixed inset-0 z-0 bg-white/85 pointer-events-none" />

      <div className="relative z-10 container mx-auto px-4 py-12 max-w-7xl">
        <header className="text-center mb-12 space-y-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl md:text-6xl font-heading font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-purple-600 mb-4 drop-shadow-sm">
              Milestone Tracker
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto font-medium">
              Celebrating the dedication and journey of our team.
            </p>
          </motion.div>
        </header>

        {employees.length === 0 ? (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="max-w-xl mx-auto bg-white/80 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/50"
          >
            <FileUpload onFileUpload={handleFileUpload} />
            
            <div className="mt-8 p-4 bg-amber-50/50 rounded-lg border border-amber-100 text-sm text-amber-800">
              <p className="font-semibold mb-2">Required Format (.xlsx or .csv):</p>
              <div className="grid grid-cols-4 gap-2 font-mono text-xs">
                <div className="bg-white p-2 rounded border shadow-sm">Name</div>
                <div className="bg-white p-2 rounded border shadow-sm">Department</div>
                <div className="bg-white p-2 rounded border shadow-sm">DOB</div>
                <div className="bg-white p-2 rounded border shadow-sm">DateOfJoining</div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {/* Controls */}
            <div className="flex justify-between items-center backdrop-blur-md bg-white/60 p-4 rounded-xl border border-white/40 shadow-lg sticky top-4 z-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-full">
                  <Trophy className="w-5 h-5 text-amber-600" />
                </div>
                <span className="font-semibold text-gray-800">
                  Found {totalAnniversaries} Anniversaries · {totalBirthdays} Birthdays Today
                </span>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleDownloadImage}
                  className="bg-gradient-to-r from-amber-500 to-purple-600 text-white hover:opacity-90 transition-opacity shadow-md"
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Download Image
                </Button>
                <Button 
                  onClick={handleSendEmail}
                  disabled={sendingEmail}
                  className="bg-gradient-to-r from-purple-500 to-amber-600 text-white hover:opacity-90 transition-opacity shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  {sendingEmail ? 'Sending...' : 'Send Mail'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setEmployees([])}
                  className="hover:bg-destructive/5 hover:text-destructive hover:border-destructive/30 transition-colors bg-white/50"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  New File
                </Button>
              </div>
            </div>

            <div ref={contentRef} className="space-y-12">
              {anniversaryPages.map((pageSections, pageIdx) => (
                <div
                  key={`anniv-${pageIdx}`}
                  data-card
                  className="relative bg-white/90 backdrop-blur-sm shadow-2xl rounded-none p-12 min-h-[800px] max-w-4xl mx-auto overflow-hidden border-8 border-double border-amber-200/50"
                >
                  <div 
                    className="absolute inset-0 z-0 opacity-15 pointer-events-none mix-blend-multiply"
                    style={{
                      backgroundImage: `url(${generatedImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  />
                  
                  <header className="relative z-10 text-center mb-16 border-b-2 border-amber-200 pb-8">
                    <h2 className="text-5xl font-heading font-black text-amber-900 uppercase tracking-widest mb-2">
                      Anniversaries
                    </h2>
                    <p className="text-amber-700 font-serif italic text-xl">Celebrating our team's milestones</p>
                  </header>

                  {pageSections.length > 0 ? (
                    <div className="relative z-10 columns-1 md:columns-2 gap-12 space-y-12">
                      {pageSections.map(({ title, employees }) => (
                        <div key={`${title}-${employees[0]?.Name ?? 'group'}`} className="break-inside-avoid mb-12">
                          <div className="relative mb-6">
                            <h3 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-500 to-purple-700 leading-none">
                              {title}
                            </h3>
                            <div className="h-1 w-20 bg-gradient-to-r from-amber-400 to-purple-600 mt-2 rounded-full" />
                          </div>

                          <ul className="space-y-3">
                            {employees.map((employee, idx) => (
                              <li key={`${employee.Name}-${idx}`} className="flex items-baseline justify-between border-b border-amber-100 pb-1 last:border-0">
                                <span className="font-heading font-bold text-slate-800 text-lg">
                                  {employee.Name}
                                </span>
                                <span className="text-sm font-medium text-amber-600/80 italic uppercase tracking-wider">
                                  {employee.Department}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 relative z-10">
                      <p className="text-xl text-gray-500 font-medium">No upcoming anniversaries found.</p>
                    </div>
                  )}
                  
                  <div className="absolute bottom-4 right-6 text-amber-900/30 text-xs font-bold uppercase tracking-widest">
                    Generated on {new Date().toLocaleDateString()}
                  </div>
                </div>
              ))}

              {birthdayPages.map((pageSections, pageIdx) => (
                <div
                  key={`bday-${pageIdx}`}
                  data-card
                  className="relative bg-white/90 backdrop-blur-sm shadow-2xl rounded-none p-12 min-h-[800px] max-w-4xl mx-auto overflow-hidden border-8 border-double border-amber-200/50"
                >
                  <div 
                    className="absolute inset-0 z-0 opacity-15 pointer-events-none mix-blend-multiply"
                    style={{
                      backgroundImage: `url(${generatedImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  />
                  
                  <header className="relative z-10 text-center mb-16 border-b-2 border-amber-200 pb-8">
                    <h2 className="text-5xl font-heading font-black text-amber-900 uppercase tracking-widest mb-2">
                      Birthdays
                    </h2>
                    <p className="text-amber-700 font-serif italic text-xl">
                      Celebrating our teammates born on {format(today, 'MMMM d')}
                    </p>
                  </header>

                  {pageSections.length > 0 ? (
                    <div className="relative z-10 columns-1 md:columns-2 gap-12 space-y-12">
                      {pageSections.map(({ title, subtitle, employees }) => (
                        <div key={`${title}-${employees[0]?.Name ?? 'group'}`} className="break-inside-avoid mb-12">
                          <div className="relative mb-6">
                            <div className="text-lg font-semibold text-amber-800 mt-1">{subtitle}</div>
                            <div className="h-1 w-20 bg-gradient-to-r from-amber-400 to-purple-600 mt-2 rounded-full" />
                          </div>

                          <ul className="space-y-3">
                            {employees.map((employee, idx) => (
                              <li key={`${employee.Name}-${idx}`} className="flex items-baseline justify-between border-b border-amber-100 pb-1 last:border-0">
                                <span className="font-heading font-bold text-slate-800 text-lg">
                                  {employee.Name}
                                </span>
                                <span className="text-sm font-medium text-amber-600/80 italic uppercase tracking-wider">
                                  {employee.Department}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 relative z-10">
                      <p className="text-xl text-gray-500 font-medium">No birthdays today.</p>
                    </div>
                  )}
                  
                  <div className="absolute bottom-4 right-6 text-amber-900/30 text-xs font-bold uppercase tracking-widest">
                    Generated on {new Date().toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
