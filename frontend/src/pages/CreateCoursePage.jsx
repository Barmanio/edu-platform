import { useNavigate } from 'react-router-dom';
import CreateCourseForm from '../components/CreateCourseForm';

export default function CreateCoursePage() {
 const navigate = useNavigate();

 const handleSuccess = (courseId) => {
 navigate(`/admin/course/${courseId}/edit`, { replace: true });
 };

 return (
 <div className="container">
 <h1>📘 Создать курс</h1>
 <CreateCourseForm onSuccess={handleSuccess} />
 <button onClick={() => navigate(-1)} className="btn btn-outline">
 ← Назад
 </button>
 </div>
 );
}
