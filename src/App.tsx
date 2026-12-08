import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AboutView } from './components/AboutView';
import { BookingView } from './components/BookingView';
import { DoctorPortalView } from './components/DoctorPortalView';
import { DoctorsView } from './components/DoctorsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar, type AppRoute } from './components/Navbar';
import { PatientPortalView } from './components/PatientPortalView';
import { ServicesView } from './components/ServicesView';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { DOCTORS_CATALOG } from './data/clinicCatalog';
import { subscribeDoctors } from './services/clinicService';
import type { Doctor } from './types/clinic';

function CarePlusAppShell() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [doctors, setDoctors] = useState<Doctor[]>(DOCTORS_CATALOG);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [bookingPreselectDept, setBookingPreselectDept] = useState<string | null>(null);
  const [bookingPreselectDoctor, setBookingPreselectDoctor] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeDoctors((updated) => {
      setDoctors(updated);
    });
    return () => unsub();
  }, []);

  const navigateTo = (nextRoute: AppRoute) => {
    if (nextRoute !== 'services') {
      setSelectedServiceId(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setRoute('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookWithDoctor = (doctor: Doctor) => {
    setBookingPreselectDept(doctor.departmentId);
    setBookingPreselectDoctor(doctor.id);
    setRoute('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookService = (serviceId: string, doctor?: Doctor) => {
    setBookingPreselectDept(serviceId);
    setBookingPreselectDoctor(doctor?.id || null);
    setRoute('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B131E] text-[#17324D] dark:text-[#F0F6FC] transition-colors duration-150">
      <Navbar activeRoute={route} onNavigate={navigateTo} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${route}-${selectedServiceId || 'root'}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === 'home' && (
              <HomeView
                doctors={doctors}
                onNavigate={navigateTo}
                onSelectService={handleSelectService}
                onBookWithDoctor={handleBookWithDoctor}
              />
            )}
            {route === 'services' && (
              <ServicesView
                doctors={doctors}
                selectedServiceId={selectedServiceId}
                onSelectService={setSelectedServiceId}
                onBookService={handleBookService}
              />
            )}
            {route === 'doctors' && (
              <DoctorsView doctors={doctors} onBookWithDoctor={handleBookWithDoctor} />
            )}
            {route === 'about' && <AboutView doctors={doctors} onNavigate={navigateTo} />}
            {route === 'booking' && (
              <BookingView
                doctors={doctors}
                preselectedDepartmentId={bookingPreselectDept}
                preselectedDoctorId={bookingPreselectDoctor}
                onNavigate={navigateTo}
              />
            )}
            {route === 'patient-portal' && (
              <PatientPortalView doctors={doctors} onNavigate={navigateTo} />
            )}
            {route === 'doctor-portal' && (
              <DoctorPortalView doctors={doctors} onNavigate={navigateTo} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigateTo} onSelectService={handleSelectService} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <CarePlusAppShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
