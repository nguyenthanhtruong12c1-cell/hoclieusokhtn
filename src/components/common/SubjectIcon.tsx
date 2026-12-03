import { FlaskConical, Globe2, Leaf, Zap } from 'lucide-react';
import { Subject } from '../../types';

interface SubjectIconProps {
  subject: Subject;
  className?: string;
}

export function SubjectIcon({ subject, className = 'h-4 w-4' }: SubjectIconProps) {
  switch (subject) {
    case 'matter':
      return <FlaskConical className={`${className} text-teal-600`} />;
    case 'living':
      return <Leaf className={`${className} text-emerald-600`} />;
    case 'energy':
      return <Zap className={`${className} text-sky-600`} />;
    case 'earth':
      return <Globe2 className={`${className} text-indigo-600`} />;
  }
}
