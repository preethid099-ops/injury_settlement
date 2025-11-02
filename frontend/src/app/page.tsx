import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <div className="max-w-md p-8 bg-white rounded-lg shadow-lg text-center">
        <h1 className="text-3xl font-bold text-primary-700 mb-6">
          Personal Injury Settlement Evaluation
        </h1>
        <p className="text-lg mb-8 text-gray-600">
          Access the lawyer dashboard to review and manage personal injury case submissions.
        </p>
        <Link 
          href="/dashboard" 
          className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-md hover:bg-primary-700 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
