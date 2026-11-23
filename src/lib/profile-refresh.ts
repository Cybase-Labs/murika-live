import type { QueryClient } from '@tanstack/react-query';

const PROFILE_QUERY_ROOTS = new Set([
  'currentUserProfile',
  'profileCompleteness',
  'profileSkills',
  'profileTags',
  'profileSocialLinks',
  'publicProfileSocialLinks',
  'profileEducation',
  'profileCategories',
  'profileServices',
  'portfolioItems',
  'profilePortfolioItems',
  'ownerProfileReferences',
  'profileInbox',
  'workWithMeServices',
  'verificationRequests',
  'applicationsStats',
  'jobsStats',
  'totalJobs',
  'myEvents',
  'portfolioFavorites',
  'socialAccounts',
  'socialPosts',
  'resumeFileInfo',
]);

export function refreshActiveProfileData(queryClient: QueryClient) {
  return queryClient.refetchQueries({
    type: 'active',
    predicate: query => PROFILE_QUERY_ROOTS.has(String(query.queryKey[0] ?? '')),
  });
}

export function invalidateProfileData(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    predicate: query => PROFILE_QUERY_ROOTS.has(String(query.queryKey[0] ?? '')),
  });
}

export function refreshSocialProfileData(queryClient: QueryClient, profileId: string) {
  return Promise.all([
    queryClient.refetchQueries({ queryKey: ['profileSocialLinks', profileId], type: 'active' }),
    queryClient.refetchQueries({ queryKey: ['publicProfileSocialLinks', profileId], type: 'active' }),
    queryClient.refetchQueries({ queryKey: ['socialAccounts'], type: 'active' }),
    queryClient.refetchQueries({ queryKey: ['socialPosts'], type: 'active' }),
  ]);
}
