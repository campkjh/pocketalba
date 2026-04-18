import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

// SVG icons from design
function IconHome({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path d="M13.8467 7.07018C14.5381 6.58208 15.4628 6.58208 16.1543 7.07018L22.5605 11.5926C23.0913 11.9674 23.4072 12.5767 23.4072 13.2264V21.6844C23.4071 22.7889 22.5117 23.6844 21.4072 23.6844H17.9381C17.7172 23.6844 17.5381 23.5053 17.5381 23.2844V18.9467C17.5381 18.7258 17.359 18.5467 17.1381 18.5467H12.8629C12.642 18.5467 12.4629 18.7258 12.4629 18.9467V23.2844C12.4629 23.5053 12.2838 23.6844 12.0629 23.6844H8.59375C7.48923 23.6844 6.59383 22.7889 6.59375 21.6844V13.2264C6.59375 12.5767 6.90963 11.9674 7.44043 11.5926L13.8467 7.07018Z" fill={c}/>
    </svg>
  );
}

function IconJobs({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path fillRule="evenodd" clipRule="evenodd" d="M12.975 6.7499H17.0246C17.2366 6.74988 17.4383 6.74986 17.6082 6.76375C17.7936 6.77889 18.0062 6.81421 18.2186 6.92247C18.5166 7.07427 18.7588 7.31649 18.9106 7.61442C19.0188 7.8269 19.0542 8.03949 19.0693 8.22483C19.0832 8.3948 19.0832 8.5965 19.0831 8.80843L19.0831 9.66657L19.8626 9.66657C20.3042 9.66656 20.6802 9.66654 20.9889 9.69177C21.3132 9.71826 21.6287 9.77629 21.9303 9.92997C22.385 10.1617 22.7547 10.5314 22.9864 10.9861C23.1401 11.2877 23.1981 11.6032 23.2246 11.9275C23.2498 12.2362 23.2498 12.6121 23.2498 13.0537V19.0294C23.2498 19.4709 23.2498 19.847 23.2246 20.1556C23.1981 20.4799 23.1401 20.7954 22.9864 21.097C22.7547 21.5518 22.385 21.9215 21.9303 22.1532C21.6287 22.3068 21.3132 22.3649 20.9889 22.3914C20.6802 22.4166 20.3042 22.4166 19.8627 22.4166H10.137C9.69547 22.4166 9.31945 22.4166 9.01077 22.3914C8.68647 22.3649 8.37098 22.3068 8.06937 22.1532C7.61465 21.9215 7.24494 21.5518 7.01325 21.097C6.85957 20.7954 6.80154 20.4799 6.77505 20.1556C6.74983 19.847 6.74984 19.471 6.74985 19.0295V13.0537C6.74984 12.6122 6.74983 12.2362 6.77505 11.9275C6.80154 11.6032 6.85957 11.2877 7.01325 10.9861C7.24494 10.5314 7.61465 10.1617 8.06937 9.92997C8.37098 9.77629 8.68647 9.71826 9.01077 9.69177C9.31946 9.66654 9.69545 9.66656 10.137 9.66657L10.9165 9.66657L10.9165 8.80844C10.9165 8.5965 10.9165 8.3948 10.9304 8.22483C10.9455 8.03949 10.9808 7.8269 11.0891 7.61442C11.2409 7.31649 11.4831 7.07427 11.781 6.92247C11.9935 6.81421 12.2061 6.77889 12.3914 6.76375C12.5614 6.74986 12.7631 6.74988 12.975 6.7499ZM12.4164 9.66662H17.5831V8.33319C17.5831 8.28716 17.5457 8.24985 17.4997 8.24985H12.4997C12.4537 8.24985 12.4164 8.28716 12.4164 8.33319V9.66662ZM12.4998 13.4166C12.0855 13.4166 11.7498 13.7524 11.7498 14.1666C11.7498 14.5808 12.0855 14.9166 12.4998 14.9166H17.4997C17.9139 14.9166 18.2497 14.5808 18.2497 14.1666C18.2497 13.7524 17.9139 13.4166 17.4997 13.4166H12.4998Z" fill={c}/>
    </svg>
  );
}

function IconSearch({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path fillRule="evenodd" clipRule="evenodd" d="M13.3336 6.41699C9.51368 6.41699 6.41699 9.51369 6.41699 13.3337C6.41699 17.1536 9.51368 20.2503 13.3336 20.2503C14.8527 20.2503 16.2574 19.7606 17.3985 18.9304L21.3177 22.8497C21.7408 23.2727 22.4267 23.2727 22.8498 22.8497C23.2728 22.4266 23.2728 21.7407 22.8498 21.3176L18.9305 17.3983C19.7606 16.2573 20.2503 14.8527 20.2503 13.3337C20.2503 9.51369 17.1536 6.41699 13.3336 6.41699ZM8.58365 13.3337C8.58365 10.7103 10.7103 8.58366 13.3336 8.58366C15.957 8.58366 18.0836 10.7103 18.0836 13.3337C18.0836 15.957 15.957 18.0837 13.3336 18.0837C10.7103 18.0837 8.58365 15.957 8.58365 13.3337Z" fill={c}/>
    </svg>
  );
}

function IconShorts({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path fillRule="evenodd" clipRule="evenodd" d="M14.6744 7.01007C15.1952 6.18976 16.342 6.01784 17.0699 6.69563C20.4836 9.87419 22.625 12.924 22.625 16.334C22.625 20.4301 19.4404 23.6673 15 23.6673C12.8062 23.6673 10.8947 22.9186 9.52708 21.6038C8.15777 20.2874 7.375 18.4423 7.375 16.334C7.375 14.0627 8.30117 11.8862 9.88327 10.219C10.4068 9.66729 11.2403 9.69125 11.7593 10.1584L12.3423 10.6831L14.6744 7.01007ZM12.0833 18.0004C12.0833 19.5837 13.375 20.8337 15 20.8337C16.625 20.8337 17.9166 19.5837 17.9166 18.0004C17.9166 16.417 16.625 15.167 15 13.7504C13.375 15.167 12.0833 16.417 12.0833 18.0004Z" fill={c}/>
    </svg>
  );
}

function IconCommunity({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path d="M15 6.5C10.0294 6.5 6 9.7 6 13.65c0 2.05 1.08 3.9 2.82 5.22L8 23l3.9-2.2c.98.23 2.02.35 3.1.35 4.97 0 9-3.2 9-7.15S19.97 6.5 15 6.5Z" stroke={c} strokeWidth="1.6" strokeLinejoin="round"/>
      <circle cx="11" cy="13.5" r="1.1" fill={c}/>
      <circle cx="15" cy="13.5" r="1.1" fill={c}/>
      <circle cx="19" cy="13.5" r="1.1" fill={c}/>
    </svg>
  );
}

function IconMyPage({ active }: { active: boolean }) {
  const c = active ? '#2B313D' : '#9CA3AF';
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <rect x="1.3" y="4.96992" width="27.4" height="20.06" rx="10.03" stroke={c} strokeWidth="1.6"/>
      <path d="M7.004 10.24H8.624L11.276 13.924L14.036 10.24H15.584V19H13.952V12.856L11.264 16.48L8.636 12.916V19H7.004V10.24ZM18.909 18.652L16.029 11.98H17.757L19.713 16.708L21.561 11.98H23.265L19.077 22.24H17.433L18.909 18.652Z" fill={c}/>
    </svg>
  );
}

const NAV_ITEMS = [
  { to: '/', label: '홈', exact: true, Icon: IconHome },
  { to: '/jobs', label: '구인공고', exact: false, Icon: IconJobs },
  { to: '/community', label: '커뮤니티', exact: false, Icon: IconCommunity },
  { to: '/search', label: '검색', exact: false, Icon: IconSearch },
  { to: '/shorts', label: '꿀템공유', exact: false, Icon: IconShorts },
  { to: '/my', label: '마이페이지', exact: false, Icon: IconMyPage },
];

export default function BottomNavigation() {
  const location = useLocation();
  const { user } = useAuth();

  // Hide on admin pages
  if (location.pathname.startsWith('/admin')) return null;

  function isActive(item: typeof NAV_ITEMS[0]) {
    if (item.exact) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-100 safe-area-bottom">
      <div className="flex items-center justify-around px-2 h-[82px]">
        {NAV_ITEMS.map(item => {
          const active = isActive(item);
          const to = item.to === '/my'
            ? (!user ? '/login' : user.role === 'ADMIN' ? '/admin' : user.role === 'BUSINESS' ? '/business/dashboard' : '/my')
            : item.to;

          return (
            <Link key={item.to} to={to} className="flex-1">
              <motion.div
                whileTap={{ scale: 0.88, opacity: 0.7 }}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                className="flex flex-col items-center gap-0.5 py-1"
              >
                <item.Icon active={active} />
                <span className={`text-xs font-semibold transition-colors ${active ? 'text-[#2B313D]' : 'text-[#9CA3AF]'}`}>
                  {item.label}
                </span>
                {active && (
                  <motion.div
                    layoutId="bottomNavDot"
                    className="w-1 h-1 rounded-full bg-[#2B313D]"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
