import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const IND_LABEL: Record<string, string> = {
  ROOM_SALON: '룸싸롱', KARAOKE: '노래주점', MASSAGE: '마사지',
  BAR: '바', HOST: '호스트', TEN5: '텐쩜오', OTHER: '기타',
};
const SAL: Record<string, string> = { NEGOTIABLE: '협의', HOURLY: '시급', DAILY: '일급', MONTHLY: '월급', SHORT_TERM: '단기' };

function formatSal(job: JobCardProps['job']): string {
  const t = SAL[job.salaryType] || '';
  if (job.salaryMin && job.salaryMax)
    return `${t} ${(job.salaryMin / 10000).toFixed(0)}만~${(job.salaryMax / 10000).toFixed(0)}만`;
  if (job.salaryMin) return `${t} ${(job.salaryMin / 10000).toFixed(0)}만~`;
  if (job.salaryMax) return `${t} ~${(job.salaryMax / 10000).toFixed(0)}만`;
  return t;
}

interface JobCardProps {
  job: {
    id: string;
    title: string;
    industry: string;
    salaryType: string;
    salaryMin?: number;
    salaryMax?: number;
    regionCity: string;
    regionDetail?: string;
    mainImage?: string;
    jumpedAt?: string;
    businessProfile?: { businessName?: string };
    keywords?: { id: string; keyword: { name: string } }[];
  };
  index?: number;
}

export default function JobCard({ job, index = 0 }: JobCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: index * 0.05, ease: 'easeOut' }}
      className="group"
    >
      <Link to={`/jobs/${job.id}`} className="flex flex-col rounded-xl overflow-hidden h-full">
        {/* Image */}
        <div className="relative overflow-hidden rounded-lg">
          {job.mainImage ? (
            <img src={job.mainImage} alt={job.title} className="w-full aspect-[258/138] object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full aspect-[258/138] bg-gray-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-gray-400">
                {job.businessProfile?.businessName?.[0]?.toUpperCase() ?? '?'}
              </span>
            </div>
          )}
          {/* Industry badge overlay — top right */}
          <span className="absolute top-2 right-2 text-xs font-bold px-1.5 py-0.5 rounded bg-black/70 text-white">
            {IND_LABEL[job.industry] || '기타'}
          </span>
          {job.jumpedAt && (
            <span className="absolute top-2 left-2 text-xs font-bold px-1.5 py-0.5 rounded bg-red-500 text-white">핫</span>
          )}
        </div>

        {/* Content */}
        <div className="px-2.5 pt-2 pb-2.5 flex-1 flex flex-col">
          <h3 className="font-semibold text-[#111111] text-sm leading-snug mb-2 line-clamp-2">
            {job.title}
          </h3>

          {/* Tags */}
          <div className="flex flex-wrap gap-1 mt-auto">
            <span className="text-[10px] font-medium bg-[#848CFF] text-white px-2 py-0.5 rounded">
              {formatSal(job)}
            </span>
            {job.keywords?.slice(0, 1).map(k => (
              <span key={k.id} className="text-[10px] bg-[#F6F6F6] text-[#999999] px-2 py-0.5 rounded">
                {k.keyword.name}
              </span>
            ))}
            <span className="text-[10px] bg-[#F6F6F6] text-[#999999] px-2 py-0.5 rounded">즉시출근</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
