import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

/** 흰 배경 ↔ 어두운 배경 전환 버튼. 지금 테마가 아닌 쪽 아이콘을 보여 준다. */
const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, toggle } = useTheme();
  const label = theme === 'light' ? '어두운 배경으로 보기' : '흰 배경으로 보기';
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={className}>
      {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
