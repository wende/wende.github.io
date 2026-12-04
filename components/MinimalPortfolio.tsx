import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CV_DATA } from '../constants';
import { Experience, Project } from '../types';

const ArrowUpRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    className={className}
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4.75 11.25L11.25 4.75" />
    <path d="M5.75 4.75H11.25V10.25" />
  </svg>
);

const ArrowRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    className={className}
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3.5 8H12.5" />
    <path d="M8.75 4.25L12.5 8L8.75 11.75" />
  </svg>
);

const ChevronIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    className={className}
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 3.75L10.25 8L6 12.25" />
  </svg>
);

function shouldHandleSpaClick(e: React.MouseEvent<HTMLAnchorElement>) {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

const ProjectRow: React.FC<{ item: Project; onNavigate?: (to: string) => void }> = ({
  item,
  onNavigate,
}) => {
  const isExternal = Boolean(item.link && !item.internal);

  return (
    <li>
      <a
        href={item.link}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        onClick={(e) => {
          if (item.internal && item.link && onNavigate && shouldHandleSpaClick(e)) {
            e.preventDefault();
            onNavigate(item.link);
          }
        }}
        className="group relative block rounded-md py-1 text-[18px] leading-[1.625] text-pretty focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-primary/40"
      >
        <span
          aria-hidden="true"
          className="hover-indicator pointer-events-none absolute top-[10px] -left-6 hidden text-ink-secondary sm:block"
        >
          {isExternal ? (
            <ArrowUpRightIcon className="h-[15px] w-[15px]" />
          ) : (
            <ArrowRightIcon className="h-[15px] w-[15px]" />
          )}
        </span>
        <span className="row-title font-[450] text-ink-primary underline decoration-transparent underline-offset-[3px] decoration-1 transition-colors duration-150">
          {item.name}
        </span>{' '}
        <span className="row-subtitle font-normal text-ink-tertiary transition-colors duration-150">
          {item.tagline ?? item.description}
        </span>
        {isExternal && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    </li>
  );
};

interface ExperienceRowProps {
  job: Experience;
  expanded: boolean;
  onToggle: () => void;
}

const ExperienceRow: React.FC<ExperienceRowProps> = ({ job, expanded, onToggle }) => {
  const companyLabel = job.shortCompany ?? job.company;
  const roleLabel = job.shortRole ?? job.role;
  const durationLabel = job.shortPeriod
    ? `${job.startYear} · ${job.shortPeriod}`
    : `${job.startYear}`;

  return (
    <li className="py-2.5 first:pt-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="group relative block w-full cursor-pointer rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-primary/40"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-[7px] -left-6 hidden text-ink-secondary transition-all duration-150 sm:block ${
            expanded ? 'opacity-100 rotate-90 text-ink-primary' : 'disclosure-indicator'
          }`}
        >
          <ChevronIcon className="h-[15px] w-[15px]" />
        </span>

        <div className="flex items-baseline justify-between gap-x-6">
          <div className="min-w-0 flex-1 text-[18px] leading-[1.55] text-pretty">
            <span className="row-title font-[450] text-ink-primary underline decoration-transparent underline-offset-[3px] decoration-1 transition-colors duration-150">
              {companyLabel}
            </span>{' '}
            <span className="row-subtitle font-normal text-ink-tertiary transition-colors duration-150">
              {roleLabel}
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 font-normal tabular-nums text-[15px] text-ink-tertiary">
            <span>{durationLabel}</span>
            <ChevronIcon
              className={`h-[14px] w-[14px] transition-transform duration-150 sm:hidden ${
                expanded ? 'rotate-90 text-ink-primary' : 'text-ink-tertiary'
              }`}
            />
          </span>
        </div>

        <p className="mt-1 text-[15px] leading-[1.6] text-ink-secondary text-pretty">
          {job.summary ?? job.description}
        </p>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-2.5 pb-1 text-[15px] leading-[1.65] text-ink-secondary">
              <p className="text-[13px] text-ink-tertiary">
                {job.role} · {job.location} · {job.period}
              </p>
              <ul className="mt-2 space-y-1.5">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="relative pl-4 text-pretty">
                    <span
                      aria-hidden="true"
                      className="absolute top-[10px] left-0 h-[3px] w-[3px] rounded-full bg-ink-tertiary"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
};

interface PortfolioIntroProps {
  skipInitialStagger?: boolean;
}

export const PortfolioIntro: React.FC<PortfolioIntroProps> = ({
  skipInitialStagger = false,
}) => {
  const enterClass = skipInitialStagger ? '' : 'animate-page-enter';

  return (
    <div
      className={`${enterClass} text-pretty`}
      style={{ '--enter-step': 0 } as React.CSSProperties}
    >
      <p className="text-[24px] font-normal leading-[33px] tracking-[-0.025em] text-ink-secondary">
        I build <span className="font-[450] text-ink-primary">agentic AI</span> infrastructure and
        developer tools, backed by 13 years of commercial experience in{' '}
        <span className="font-[450] text-ink-primary">distributed systems</span>, Elixir, and
        real-time telemetry across 20+ countries.
      </p>

      <p className="mt-3 text-[18px] leading-[1.625] text-ink-tertiary">
        Forbes 25 Under 25 (New Technology). Founded and exited a transport tech startup at 19.
        Based in {CV_DATA.contact.location}.
      </p>

      {/* Primary Links (Ask link replaced by the live Ask anything bar directly below) */}
      <nav aria-label="Primary links" className="mt-7">
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[18px] leading-[1.625] font-[450]">
          <li>
            <a href={`mailto:${CV_DATA.contact.email}`} className="minimal-link">
              Email
            </a>
          </li>
          <li>
            <a
              href={`https://github.com/${CV_DATA.contact.github}`}
              target="_blank"
              rel="noopener noreferrer"
              className="minimal-link inline-flex items-baseline gap-0.5"
            >
              <span>GitHub</span>
              <ArrowUpRightIcon className="inline-block h-[13px] w-[13px] translate-y-[1px] text-ink-secondary" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a
              href={`https://linkedin.com/in/${CV_DATA.contact.linkedin}`}
              target="_blank"
              rel="noopener noreferrer"
              className="minimal-link inline-flex items-baseline gap-0.5"
            >
              <span>LinkedIn</span>
              <ArrowUpRightIcon className="inline-block h-[13px] w-[13px] translate-y-[1px] text-ink-secondary" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a
              href={CV_DATA.cvPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="minimal-link inline-flex items-baseline gap-0.5"
            >
              <span>CV</span>
              <ArrowUpRightIcon className="inline-block h-[13px] w-[13px] translate-y-[1px] text-ink-secondary" />
              <span className="sr-only"> (PDF, opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </nav>
    </div>
  );
};

interface PortfolioSectionsProps {
  onNavigate?: (to: string) => void;
  skipInitialStagger?: boolean;
}

export const PortfolioSections: React.FC<PortfolioSectionsProps> = ({
  onNavigate,
  skipInitialStagger = false,
}) => {
  const [expandedRoles, setExpandedRoles] = useState<Record<number, boolean>>({});
  const [copiedEmail, setCopiedEmail] = useState(false);

  const softwareProjects = CV_DATA.portfolio.filter((item) => item.group === 'independent');
  const recognitionItems = CV_DATA.portfolio.filter((item) => item.group !== 'independent');

  const allExpanded =
    CV_DATA.experience.length > 0 &&
    CV_DATA.experience.every((_, idx) => Boolean(expandedRoles[idx]));

  const toggleRole = useCallback((idx: number) => {
    setExpandedRoles((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }, []);

  const toggleAllRoles = useCallback(() => {
    if (allExpanded) {
      setExpandedRoles({});
    } else {
      const next: Record<number, boolean> = {};
      CV_DATA.experience.forEach((_, idx) => {
        next[idx] = true;
      });
      setExpandedRoles(next);
    }
  }, [allExpanded]);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(CV_DATA.contact.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      window.location.href = `mailto:${CV_DATA.contact.email}`;
    }
  }, []);

  // Automatically expand all roles when printing
  useEffect(() => {
    const onBeforePrint = () => {
      const next: Record<number, boolean> = {};
      CV_DATA.experience.forEach((_, idx) => {
        next[idx] = true;
      });
      setExpandedRoles(next);
    };
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, []);

  const currentYear = new Date().getFullYear();
  const enterClass = skipInitialStagger ? '' : 'animate-page-enter';

  return (
    <div className="relative pb-16 sm:pb-28 lg:pb-32">
      {/* Highlighted projects */}
      <section
        id="projects"
        aria-labelledby="projects-heading"
        className={`${enterClass} relative mt-16 sm:mt-20`}
        style={{ '--enter-step': 2 } as React.CSSProperties}
      >
        <h2
          id="projects-heading"
          className="mb-3 text-[18px] font-[450] leading-[29px] text-ink-tertiary"
        >
          Highlighted projects
        </h2>
        <ul>
          {softwareProjects.map((project) => (
            <ProjectRow key={project.name} item={project} onNavigate={onNavigate} />
          ))}
        </ul>
      </section>

      {/* Experience */}
      <section
        id="experience"
        aria-labelledby="experience-heading"
        className={`${enterClass} relative mt-20 sm:mt-24`}
        style={{ '--enter-step': 4 } as React.CSSProperties}
      >
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2
            id="experience-heading"
            className="text-[18px] font-[450] leading-[29px] text-ink-tertiary"
          >
            Experience
          </h2>
          <button
            type="button"
            onClick={toggleAllRoles}
            className="no-print -my-1.5 -mr-1 cursor-pointer rounded-sm px-1 py-1.5 text-[14px] text-ink-tertiary transition-colors duration-150 hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-primary/40"
          >
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
        <ul>
          {CV_DATA.experience.map((job, idx) => (
            <ExperienceRow
              key={`${job.company}-${job.startYear}`}
              job={job}
              expanded={Boolean(expandedRoles[idx])}
              onToggle={() => toggleRole(idx)}
            />
          ))}
        </ul>
      </section>

      {/* Expertise */}
      <section
        id="expertise"
        aria-labelledby="expertise-heading"
        className={`${enterClass} relative mt-20 sm:mt-24`}
        style={{ '--enter-step': 5 } as React.CSSProperties}
      >
        <h2
          id="expertise-heading"
          className="mb-4 text-[18px] font-[450] leading-[29px] text-ink-tertiary"
        >
          Expertise
        </h2>
        <dl className="space-y-2.5 text-[16px] leading-[1.6]">
          {CV_DATA.skills.map((group) => (
            <div
              key={group.category}
              className="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-[136px_1fr]"
            >
              <dt className="font-[450] text-ink-primary">
                {group.shortCategory ?? group.category}
              </dt>
              <dd className="text-ink-secondary">{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Recognition & Community */}
      <section
        id="recognition"
        aria-labelledby="recognition-heading"
        className={`${enterClass} relative mt-20 sm:mt-24`}
        style={{ '--enter-step': 6 } as React.CSSProperties}
      >
        <h2
          id="recognition-heading"
          className="mb-3 text-[18px] font-[450] leading-[29px] text-ink-tertiary"
        >
          Recognition &amp; Community
        </h2>
        <ul className="space-y-1.5">
          {recognitionItems.map((item) => (
            <li
              key={item.name}
              className="flex items-baseline justify-between gap-x-6 py-0.5"
            >
              <div className="min-w-0 flex-1 text-[18px] leading-[1.6] text-pretty">
                <span className="font-[450] text-ink-primary">{item.name}</span>{' '}
                <span className="font-normal text-ink-tertiary">
                  {item.tagline ?? item.description}
                </span>
              </div>
              {item.period && (
                <span className="shrink-0 tabular-nums text-[15px] text-ink-tertiary">
                  {item.period}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Background & Contact */}
      <section
        id="background"
        aria-labelledby="background-heading"
        className={`${enterClass} relative mt-20 sm:mt-24`}
        style={{ '--enter-step': 7 } as React.CSSProperties}
      >
        <h2
          id="background-heading"
          className="mb-4 text-[18px] font-[450] leading-[29px] text-ink-tertiary"
        >
          Background
        </h2>
        <div className="space-y-3 text-[16px] leading-[1.65] text-ink-secondary text-pretty">
          <p>
            Studied {CV_DATA.education.focus} at{' '}
            <span className="font-[450] text-ink-primary">{CV_DATA.education.school}</span>.{' '}
            {CV_DATA.education.details}
          </p>
          <p>Outside software: {CV_DATA.hobbies.join(', ').toLowerCase()}.</p>
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1">
            <a href={`mailto:${CV_DATA.contact.email}`} className="minimal-link">
              {CV_DATA.contact.email}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="no-print cursor-pointer text-[13px] text-ink-tertiary transition-colors hover:text-ink-primary"
            >
              {copiedEmail ? 'Copied' : 'Copy'}
            </button>
            <span aria-hidden="true" className="text-ink-tertiary">
              ·
            </span>
            <a
              href={`tel:${CV_DATA.contact.phone.replace(/[^+\d]/g, '')}`}
              className="tabular-nums text-ink-secondary transition-colors hover:text-ink-primary"
            >
              {CV_DATA.contact.phone}
            </a>
            <span aria-hidden="true" className="text-ink-tertiary">
              ·
            </span>
            <span>{CV_DATA.contact.location}</span>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer
        className={`${enterClass} relative mt-24 flex items-baseline justify-between text-[16px] text-ink-tertiary`}
        style={{ '--enter-step': 8 } as React.CSSProperties}
      >
        <div className="flex items-baseline gap-5">
          <a href="/llms.txt" className="minimal-link-muted">
            llms.txt
          </a>
          <a
            href={CV_DATA.cvPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="minimal-link-muted"
          >
            CV (PDF)
          </a>
        </div>
        <span className="tabular-nums">{currentYear}</span>
      </footer>
    </div>
  );
};
