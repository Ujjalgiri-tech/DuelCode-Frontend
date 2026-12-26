import PracticePage from "../Practice/PracticePage";

/**
 * Module entry route. Clicking a module card opens the existing coding
 * workspace in sequential mode: the backend assigns only the current question
 * and the Python adaptive engine chooses each next question.
 */
export default function ModuleDetailPage() {
  return <PracticePage moduleMode />;
}
