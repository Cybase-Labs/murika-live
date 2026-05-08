/* ---------------- Skeleton Card ---------------- */
export const JobSkeletonCard = () => (
    <div className="bg-white border border-gray-200 rounded-lg p-4 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
      <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
      <div className="space-y-2">
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
        <div className="h-3 bg-gray-200 rounded w-2/3" />
      </div>
      <div className="mt-4 h-8 bg-gray-200 rounded w-full" />
    </div>
  );
  
  /* ---------------- Skeleton Grid ---------------- */
  export const JobSkeletonGrid = () => {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mt-6 md:mt-10">
        {Array.from({ length: 6 }).map((_, idx) => (
          <JobSkeletonCard key={idx} />
        ))}
      </div>
    );
  };

  //card skeleton grid
  export const CardSkeleton = () => {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 cursor-pointer mb-6 animate-pulse">
      {/* Image skeleton */}
      <div className="h-64 bg-gray-200" />

      {/* Card content skeleton */}
      <div className="p-4">
        {/* Profile info skeleton */}
        <div className="flex items-center gap-3 mb-3">
          {/* Avatar skeleton */}
          <div className="w-10 h-10 rounded-full bg-gray-200" />
          
          {/* Name and title skeleton */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-4 bg-gray-200 rounded w-24" />
              <div className="w-4 h-4 rounded-full bg-gray-200" />
            </div>
            <div className="h-3 bg-gray-200 rounded w-32" />
          </div>
        </div>

        {/* Skills tags skeleton */}
        <div className="flex gap-2">
          <div className="h-6 bg-gray-200 rounded-full w-16" />
          <div className="h-6 bg-gray-200 rounded-full w-12" />
          <div className="h-6 bg-gray-200 rounded-full w-20" />
        </div>
      </div>
    </div>
  );
};

export const CardsGridSkeleton = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-6">
      {Array.from({ length: 8 }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
};

/* Single hero card skeleton: text (left) + separator + image (right). Matches knowledge-hub hero. */
const KnowledgeHubHeroCardSkeleton = ({ isBottomCard = false }: { isBottomCard?: boolean }) => {
  const textFlex = isBottomCard ? 'flex-[0.4]' : 'flex-1';
  const mediaFlex = isBottomCard ? 'flex-[0.6]' : 'flex-1';
  return (
    <div className="px-3 bg-white flex h-full min-h-[420px] overflow-hidden">
      <div className={`my-6 ${textFlex} min-w-0 flex flex-col justify-between py-8 px-8`}>
        <div>
          <div className="space-y-3">
            <div className="h-7 bg-gray-200 rounded w-full max-w-[90%]" />
            <div className="h-7 bg-gray-200 rounded w-4/5" />
            <div className="h-7 bg-gray-200 rounded w-3/5" />
          </div>
          <div className="mt-5 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-5/6" />
            <div className="h-4 bg-gray-200 rounded w-4/6" />
          </div>
        </div>
        <div className="mt-8 h-3 bg-gray-200 rounded w-24 mx-auto" />
      </div>
      <div className="w-[1px] mr-2 flex-shrink-0 bg-gray-300 min-h-full self-stretch" aria-hidden />
      <div className={`my-6 ${mediaFlex} min-w-0 min-h-[380px] bg-gray-300`} />
    </div>
  );
};

export const KnowledgeHubCategoriesSkeleton = () => {
  return (
    <div className="flex flex-col gap-4 sm:gap-5 animate-pulse">
      {/* Row 1: 2 cards (50/50) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <KnowledgeHubHeroCardSkeleton isBottomCard={false} />
        <KnowledgeHubHeroCardSkeleton isBottomCard={false} />
      </div>
      {/* Row 2: 3 cards (wider image) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <KnowledgeHubHeroCardSkeleton isBottomCard={true} />
        <KnowledgeHubHeroCardSkeleton isBottomCard={true} />
        <KnowledgeHubHeroCardSkeleton isBottomCard={true} />
      </div>
    </div>
  );
};

export const EventGridSkeleton = () => {
  return (
    <div className="min-h-screen bg-gray-50 animate-pulse">
      <div className="h-16 bg-white border-b border-gray-200"></div>
      
      <div className="max-w-6xl mx-auto px-8 lg:px-16 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <div className="h-5 bg-gray-200 rounded w-16"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Cover Image */}
            <div className="h-96 rounded-2xl bg-gray-300"></div>
            
            {/* Main Content Card */}
            <div className="bg-white rounded-2xl shadow-sm p-8">
              <div className="h-8 bg-gray-200 rounded w-3/4 mb-6"></div>
              <div className="space-y-4 mb-8">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                <div className="h-4 bg-gray-200 rounded w-4/6"></div>
              </div>
              
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="h-10 bg-gray-200 rounded-xl mb-4"></div>
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-4 bg-gray-200 rounded w-full"></div>
                ))}
              </div>
              <div className="h-12 bg-gray-200 rounded-xl mt-6"></div>
            </div>
            
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="w-full h-64 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
  
  /* ---------------- Profile Sidebar Skeleton ---------------- */
  export const ProfileSidebarSkeleton = () => (
    <div className="bg-white rounded-2xl overflow-hidden  h-full flex flex-col animate-pulse">
      {/* Profile Picture */}
      <div className="w-full h-[280px] bg-gray-300" />
      
      {/* Profile Content */}
      <div className="p-6 flex-1 flex flex-col">
        {/* Name */}
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 bg-gray-200 rounded w-32" />
          <div className="h-5 w-5 bg-gray-200 rounded" />
        </div>

        {/* Personal Information */}
        <div className="mb-6">
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-24" />
            <div className="h-4 bg-gray-200 rounded w-40" />
            <div className="h-4 bg-gray-200 rounded w-36" />
          </div>
        </div>

        {/* Company Information */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-32 mb-3" />
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded w-28" />
            <div className="h-4 bg-gray-200 rounded w-36" />
          </div>
        </div>

        {/* Skills/Interests */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
          <div className="flex flex-wrap gap-2">
            <div className="h-6 bg-gray-200 rounded-full w-16" />
            <div className="h-6 bg-gray-200 rounded-full w-20" />
            <div className="h-6 bg-gray-200 rounded-full w-14" />
          </div>
        </div>

        {/* Education */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-20 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-40" />
        </div>

        {/* Certificates */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-36" />
        </div>

        {/* Work Experience */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-32 mb-3" />
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded w-28" />
            <div className="h-3 bg-gray-200 rounded w-24" />
          </div>
        </div>

        {/* Social Links */}
        <div className="mb-6">
          <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
          <div className="flex gap-2">
            <div className="h-8 w-8 bg-gray-200 rounded" />
            <div className="h-8 w-8 bg-gray-200 rounded" />
            <div className="h-8 w-8 bg-gray-200 rounded" />
          </div>
        </div>

        {/* CV Section */}
        <div>
          <div className="h-4 bg-gray-200 rounded w-16 mb-3" />
          <div className="h-16 bg-gray-200 rounded-lg" />
        </div>
      </div>
    </div>
  );

  /* ---------------- Banner Skeleton ---------------- */
  export const BannerSkeleton = () => (
    <div className="bg-white rounded-3xl overflow-hidden mb-4 md:mb-6 animate-pulse">
      <div className="flex flex-col md:flex-row items-stretch min-h-[200px]">
        {/* Left Section - Text Content */}
        <div className="flex-1 p-4 md:p-6 flex flex-col justify-center">
          <div className="h-8 bg-gray-200 rounded w-48 mb-3" />
          <div className="space-y-2 mb-4">
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-5/6" />
            <div className="h-4 bg-gray-200 rounded w-4/6" />
          </div>
          <div className="h-10 bg-gray-200 rounded-full w-32" />
        </div>
        {/* Right Section - Banner Image */}
        <div className="relative w-full md:w-[40%] min-h-[200px] md:h-auto bg-gray-300" />
      </div>
    </div>
  );

  /* ---------------- Stats Cards Skeleton ---------------- */
  export const StatsCardsSkeleton = () => (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 md:mb-6 animate-pulse">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div key={idx} className="bg-white rounded-xl p-4 md:p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-gray-200 rounded-lg w-10 h-10" />
          </div>
          <div className="h-8 bg-gray-200 rounded w-16 mb-1" />
          <div className="h-4 bg-gray-200 rounded w-24" />
        </div>
      ))}
    </div>
  );

  /* ---------------- Complete Profile Section Skeleton ---------------- */
  export const CompleteProfileSkeleton = () => (
    <div className="bg-white rounded-3xl p-4 md:p-6 mb-4 md:mb-6 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-40 mb-4" />
      <div className="flex flex-col md:flex-row lg:flex-row flex-wrap gap-3">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div key={idx} className="flex-1 min-w-[200px] p-4 bg-gray-100 rounded-xl border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-200 rounded-lg" />
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
                <div className="h-3 bg-gray-200 rounded w-32" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  /* ---------------- Tabs Skeleton ---------------- */
  export const TabsSkeleton = () => (
    <div className="bg-white rounded-xs p-4 md:p-6 animate-pulse">
      {/* Tabs */}
      <div className="flex items-center justify-between mb-4 md:mb-6 gap-4">
        <div className="flex gap-2 md:gap-4">
          <div className="h-8 bg-gray-200 rounded w-24" />
          <div className="h-8 bg-gray-200 rounded w-32" />
          <div className="h-8 bg-gray-200 rounded w-28" />
        </div>
        <div className="h-10 bg-gray-200 rounded-lg w-24" />
      </div>

      {/* Content Area */}
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="bg-gray-50 rounded-lg p-4">
            <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-full" />
              <div className="h-3 bg-gray-200 rounded w-5/6" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  /* ---------------- Full Profile Page Skeleton ---------------- */
  export const ProfilePageSkeleton = () => (
    <div className="min-h-screen bg-gray-100">
      <div className="relative">
        <div className="flex flex-col lg:flex-row gap-8 py-8 relative z-10">
          {/* Left Sidebar */}
          <aside className="w-full lg:w-1/4 lg:max-w-sm h-full">
            <ProfileSidebarSkeleton />
          </aside>

          {/* Right Main Content */}
          <main className="flex-1 rounded-lg">
            <BannerSkeleton />
            <StatsCardsSkeleton />
            <CompleteProfileSkeleton />
            <TabsSkeleton />
          </main>
        </div>
      </div>
    </div>
  );
  