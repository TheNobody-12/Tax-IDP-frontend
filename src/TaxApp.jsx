import React from 'react';
import { NavigationProvider, useNavigation } from './context/navigation';
import { SidebarShell } from './components/layout/SidebarShell';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { NewClientPage } from './pages/NewClientPage';
import { ClientProfilePage } from './pages/ClientProfilePage';
import { UploadPage } from './pages/UploadPage';
import { AllDocumentsPage } from './pages/AllDocumentsPage';
import { OtherDocsPage } from './pages/OtherDocsPage';
import { DocumentDetailPage } from './pages/DocumentDetailPage';
import { ReviewPage } from './pages/ReviewPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent = () => {
  const { currentPath } = useNavigation();
  switch (currentPath) {
    case 'dashboard': return <DashboardPage />;
    case 'clients': return <ClientsPage />;
    case 'new-client': return <NewClientPage />;
    case 'client-profile': return <ClientProfilePage />;
    case 'upload': return <UploadPage />;
    case 'documents': return <AllDocumentsPage />;
    case 'other-docs': return <OtherDocsPage />;
    case 'document-detail': return <DocumentDetailPage />;
    case 'review': return <ReviewPage />;
    case 'settings': return <SettingsPage />;
    default: return <DashboardPage />;
  }
};

export default function TaxApp() {
  return (
    <NavigationProvider>
      <SidebarShell>
        <AppContent />
      </SidebarShell>
    </NavigationProvider>
  );
}
