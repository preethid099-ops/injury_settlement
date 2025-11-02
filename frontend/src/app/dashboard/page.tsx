'use client';

import { useEffect, useState } from 'react';
import StatsCard from '../../components/dashboard/StatsCard';
import SubmissionTable from '../../components/dashboard/SubmissionTable';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import supabase, { TABLES } from '../../lib/supabase';
import { Submission, SupabaseSubmission, mapSupabaseSubmission } from '../../types/submission';

interface DashboardStats {
  totalSubmissions: number;
  recentSubmissions: number;
  avgSettlementLow: number;
  avgSettlementHigh: number;
  avgSettlementScore: number;
  treatmentLevels: Record<string, number>;
}

export default function DashboardPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  
  useEffect(() => {
    // Fetch submissions data directly from Supabase
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        
        console.log('Fetching data from Supabase...');
        
        // Fetch all submissions from Supabase
        // Using createdAt for ordering (camelCase)
        const { data: submissionsData, error: submissionsError } = await supabase
          .from(TABLES.SUBMISSIONS)
          .select('*')
          .order('createdAt', { ascending: false });
        
        // Log debugging information
        console.log('Supabase Response:', { data: submissionsData ? 'Data received' : 'No data', error: submissionsError });
          
        if (submissionsError) {
          console.error('Supabase error details:', submissionsError);
          throw new Error(`Supabase query error: ${submissionsError.message || 'Unknown error'}`);
        }
        
        if (!submissionsData) {
          console.warn('No data returned from Supabase, but no error was thrown');
          // Instead of throwing an error, just set an empty array
          setSubmissions([]);
          setStats({
            totalSubmissions: 0,
            recentSubmissions: 0,
            avgSettlementLow: 0,
            avgSettlementHigh: 0,
            avgSettlementScore: 0,
            treatmentLevels: {}
          });
          setLoading(false);
          return;
        }
        
        console.log(`Retrieved ${submissionsData.length} submissions from Supabase`);
        console.log('Sample submission:', submissionsData[0]);
        
        // Map the camelCase Supabase data to our frontend format
        const formattedSubmissions: Submission[] = submissionsData.map((submission: any) => {
          try {
            // Ensure we're handling the createdAt field properly
            const submissionData: SupabaseSubmission = {
              id: submission.id,
              fullName: submission.fullName,
              email: submission.email,
              phone: submission.phone,
              treatmentLevel: submission.treatmentLevel,
              weeksOfTreatment: submission.weeksOfTreatment,
              medicalBillsTotal: submission.medicalBillsTotal,
              lostWagesTotal: submission.lostWagesTotal,
              sharedFaultPercentage: submission.sharedFaultPercentage,
              settlementRange: submission.settlementRange || { low: 0, high: 0 },
              settlementRationale: submission.settlementRationale,
              similarCases: submission.similarCases,
              documentCount: submission.documentCount || 0,
              settlementScore: submission.settlementScore || 0,
              createdAt: submission.createdAt || new Date().toISOString(),
              updatedAt: submission.updatedAt
            };
            
            return mapSupabaseSubmission(submissionData);
          } catch (err) {
            console.error('Error mapping submission:', err, submission);
            // Return a minimal valid submission object with default values
            return {
              id: submission.id || 'unknown',
              fullName: submission.fullName || 'Unknown Name',
              email: submission.email || '',
              phone: submission.phone || '',
              treatmentLevel: submission.treatmentLevel || 'none',
              weeksOfTreatment: submission.weeksOfTreatment || 0,
              medicalBillsTotal: submission.medicalBillsTotal || 0,
              lostWagesTotal: submission.lostWagesTotal || 0,
              sharedFaultPercentage: submission.sharedFaultPercentage || 0,
              settlementRange: submission.settlementRange || { low: 0, high: 0 },
              documentCount: submission.documentCount || 0,
              settlementScore: submission.settlementScore || 0,
              createdAt: submission.createdAt || new Date().toISOString()
            };
          }
        });
        
        setSubmissions(formattedSubmissions);
        
        // Calculate dashboard stats from submissions data
        if (formattedSubmissions.length > 0) {
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
          
          const recentSubmissions = formattedSubmissions.filter(
            s => new Date(s.createdAt) >= oneWeekAgo
          ).length;
          
          const totalSettlementLow = formattedSubmissions.reduce(
            (sum, s) => sum + (s.settlementRange?.low || 0), 0
          );
          
          const totalSettlementHigh = formattedSubmissions.reduce(
            (sum, s) => sum + (s.settlementRange?.high || 0), 0
          );
          
          const totalScore = formattedSubmissions.reduce(
            (sum, s) => sum + (s.settlementScore || 0), 0
          );
          
          // Count submissions by treatment level
          const treatmentLevels = formattedSubmissions.reduce((acc, s) => {
            const level = s.treatmentLevel || 'unknown';
            acc[level] = (acc[level] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          setStats({
            totalSubmissions: formattedSubmissions.length,
            recentSubmissions,
            avgSettlementLow: formattedSubmissions.length > 0 ? totalSettlementLow / formattedSubmissions.length : 0,
            avgSettlementHigh: formattedSubmissions.length > 0 ? totalSettlementHigh / formattedSubmissions.length : 0,
            avgSettlementScore: formattedSubmissions.length > 0 ? totalScore / formattedSubmissions.length : 0,
            treatmentLevels
          });
        } else {
          setStats({
            totalSubmissions: 0,
            recentSubmissions: 0,
            avgSettlementLow: 0,
            avgSettlementHigh: 0,
            avgSettlementScore: 0,
            treatmentLevels: {}
          });
        }
        
        setLoading(false);
      } catch (err: any) {
        console.error('Error fetching data from Supabase:', err);
        setError(`Failed to fetch data: ${err.message || 'Unknown error'}. Please try again.`);
        setLoading(false);
      }
    };
    
    fetchData();
    
    // Set up Supabase real-time subscription for submissions table
    const subscription = supabase
      .channel('table-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen for inserts, updates, and deletes
          schema: 'public',
          table: TABLES.SUBMISSIONS,
        },
        (payload) => {
          console.log('Change received from Supabase:', payload);
          // Refresh all data when a change is detected
          fetchData();
        }
      )
      .subscribe((status) => {
        console.log('Supabase real-time subscription status:', status);
      });
    
    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [retryCount]);
  
  const handleRetry = () => {
    setRetryCount(prevCount => prevCount + 1);
  };
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (error) {
    return (
      <div className="text-center py-10">
        <p className="text-red-500">{error}</p>
        <button 
          onClick={handleRetry}
          className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-md"
        >
          Retry
        </button>
      </div>
    );
  }
  
  // Display even if there are no submissions
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          title="Total Cases" 
          value={stats?.totalSubmissions || 0}
          icon="cases"
          trend="up"
        />
        <StatsCard 
          title="New Cases (7d)" 
          value={stats?.recentSubmissions || 0}
          icon="recent" 
        />
        <StatsCard 
          title="Avg. Settlement" 
          value={formatCurrency((stats?.avgSettlementLow || 0) + (stats?.avgSettlementHigh || 0) / 2)}
          icon="money"
        />
        <StatsCard 
          title="Avg. Score" 
          value={Math.round(stats?.avgSettlementScore || 0)}
          icon="score"
          max={100}
        />
      </div>
      
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">Submissions</h3>
          <span className="text-sm text-gray-500">
            {submissions.length === 0 ? 'No submissions found' : `${submissions.length} submissions`}
          </span>
        </div>
        <div>
          <SubmissionTable submissions={submissions} />
        </div>
      </div>
    </div>
  );
}

// Helper function to format currency
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(value);
}
