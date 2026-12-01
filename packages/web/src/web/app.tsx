import { Route, Switch } from "wouter";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { Provider } from "./components/provider";
import HomePage from "./pages/public/home";
import AboutPage from "./pages/public/about";
import { ClassesPage, ClassDetailPage } from "./pages/public/classes";
import { EventsPage } from "./pages/public/events";
import { GalleryPage } from "./pages/public/gallery";
import { NewsPage } from "./pages/public/news";
import { AdmissionsPage } from "./pages/public/admissions";
import { ContactPage } from "./pages/public/contact";
import { CreateAccountPage } from "./pages/public/create-account";
import LoginPage from "./pages/auth/login";
import AdminDashboardPage from "./pages/admin/dashboard";
import StudentsPage from "./pages/admin/students";
import StudentDetailPage from "./pages/admin/student-detail";
import AdminClassesPage from "./pages/admin/classes";
import AdminClassDetailPage from "./pages/admin/class-detail";
import AdminEventsPage from "./pages/admin/events";
import AdminEcolagePage from "./pages/admin/ecolage";
import AdminInscriptionsPage from "./pages/admin/inscriptions";
import AdminGradesPage from "./pages/admin/grades";
import AdminBackupsPage from "./pages/admin/backups";
import AdminAccountRequestsPage from "./pages/admin/account-requests";
import AdminSettingsPage from "./pages/admin/settings";
import ParentDashboardPage from "./pages/parent/dashboard";
import { NotFoundPage } from "./pages/not-found";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/a-propos" component={AboutPage} />
        <Route path="/classes" component={ClassesPage} />
        <Route path="/classes/:code" component={ClassDetailPage} />
        <Route path="/evenements" component={EventsPage} />
        <Route path="/galerie" component={GalleryPage} />
        <Route path="/actualites" component={NewsPage} />
        <Route path="/admissions" component={AdmissionsPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/connexion" component={LoginPage} />
        <Route path="/creer-un-compte" component={CreateAccountPage} />

        <Route path="/admin" component={AdminDashboardPage} />
        <Route path="/admin/eleves" component={StudentsPage} />
        <Route path="/admin/eleves/:id" component={StudentDetailPage} />
        <Route path="/admin/classes" component={AdminClassesPage} />
        <Route path="/admin/classes/:id" component={AdminClassDetailPage} />
        <Route path="/admin/evenements" component={AdminEventsPage} />
        <Route path="/admin/ecolage" component={AdminEcolagePage} />
        <Route path="/admin/inscriptions" component={AdminInscriptionsPage} />
        <Route path="/admin/notes" component={AdminGradesPage} />
        <Route path="/admin/comptes" component={AdminAccountRequestsPage} />
        <Route path="/admin/parametres" component={AdminSettingsPage} />
        <Route path="/admin/sauvegarde" component={AdminBackupsPage} />

        <Route path="/espace-parent" component={ParentDashboardPage} />

        <Route component={NotFoundPage} />
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
