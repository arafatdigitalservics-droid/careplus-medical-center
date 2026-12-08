import { useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Search, Star } from 'lucide-react';
import { MEDICAL_SERVICES } from '../data/clinicCatalog';
import type { Doctor } from '../types/clinic';
import { DoctorAvatar } from './DoctorAvatar';

interface DoctorsViewProps {
  doctors: Doctor[];
  onBookWithDoctor: (doctor: Doctor) => void;
}

type SortOption = 'featured' | 'experience' | 'fee-asc' | 'fee-desc' | 'rating' | 'name';

export function DoctorsView({ doctors, onBookWithDoctor }: DoctorsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = doctors.filter((doc) => {
      const matchesDept =
        selectedDepartment === 'all' || doc.departmentId === selectedDepartment;
      const matchesQuery =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.qualifications.toLowerCase().includes(q) ||
        doc.bio.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'experience':
          return b.experienceYears - a.experienceYears;
        case 'fee-asc':
          return a.consultationFee - b.consultationFee;
        case 'fee-desc':
          return b.consultationFee - a.consultationFee;
        case 'rating':
          return b.rating - a.rating;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
      }
    });
  }, [doctors, searchQuery, selectedDepartment, sortBy]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div>
        <p className="text-sm font-semibold text-[#1677D2] mb-1.5">Medical Directory</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17324D] dark:text-white mb-3">
          Find a Board-Certified Specialist
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Search across our {doctors.length} specialists by clinical department, experience, or
          consultation schedule and reserve an appointment in real time.
        </p>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="rounded-2xl bg-[#F4F9FC] dark:bg-[#111C2B] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search physician name, specialty, or credentials..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              aria-label="Filter by department"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
            >
              <option value="all">All 10 Departments</option>
              {MEDICAL_SERVICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort specialists"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0B131E] border border-slate-200 dark:border-slate-700 text-sm text-[#17324D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677D2]"
            >
              <option value="featured">Sort: Featured &amp; Top Rated</option>
              <option value="experience">Sort: Most Experienced</option>
              <option value="fee-asc">Sort: Consultation Fee (Low to High)</option>
              <option value="fee-desc">Sort: Consultation Fee (High to Low)</option>
              <option value="rating">Sort: Highest Patient Rating</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing {filteredDoctors.length} of {doctors.length} specialists
          </span>
          {(searchQuery || selectedDepartment !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedDepartment('all');
              }}
              className="font-semibold text-[#1677D2] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Doctors List */}
      {filteredDoctors.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-12 text-center">
          <h3 className="text-lg font-bold text-[#17324D] dark:text-white mb-2">
            No specialists match your search
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
            Try clearing your specialization filter or searching with another clinical term.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedDepartment('all');
            }}
            className="px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold"
          >
            Reset Directory Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredDoctors.map((doc) => (
            <div
              key={doc.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2B] p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex flex-col sm:flex-row gap-5">
                  <DoctorAvatar
                    name={doc.name}
                    avatarUrl={doc.avatarUrl}
                    specialty={doc.specialty}
                    sizeClass="w-24 h-24"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-semibold text-[#1677D2] dark:text-sky-400">
                        {doc.specialty}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{doc.experienceYears} years experience</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#17324D] dark:text-slate-200 font-medium tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {doc.rating.toFixed(1)} ({doc.reviewCount})
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-[#17324D] dark:text-white">{doc.name}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {doc.qualifications}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#27AE75]" />
                      <span>{doc.officeSuite}</span>
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-4">
                  {doc.bio}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1677D2] shrink-0" />
                    <span>Available: {doc.availableDays.join(', ')}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#27AE75] shrink-0" />
                    <span className="tabular-nums">
                      {doc.availableSlots[0]} – {doc.availableSlots[doc.availableSlots.length - 1]}{' '}
                      ({doc.availableSlots.length} slots/day)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Consultation Fee{' '}
                    </span>
                    <span className="text-base font-bold text-[#17324D] dark:text-white tabular-nums">
                      ${doc.consultationFee}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBookWithDoctor(doc)}
                    className="px-5 py-2.5 rounded-xl bg-[#1677D2] hover:bg-[#1262AE] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Book Appointment
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
