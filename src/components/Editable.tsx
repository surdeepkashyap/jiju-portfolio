import { useEffect, useRef } from 'react';
import { usePortfolio } from '../context/PortfolioContext';

interface EditableTextProps {
  value: string;
  onSave: (next: string) => void;
  className?: string;
  multiline?: boolean;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  placeholder?: string;
}

/**
 * Renders text identically to normal visitors when Edit Mode is off.
 * When Developer Edit Mode is enabled, clicking any text lets you edit it
 * directly inline using the exact same font, size, color, and weight.
 */
export function EditableText({
  value,
  onSave,
  className = '',
  multiline = false,
  as: Tag = 'span',
  placeholder = 'Click to edit...',
}: EditableTextProps) {
  const { isEditing } = usePortfolio();
  const ref = useRef<HTMLElement>(null);

  // Sync external updates (e.g., reset / import JSON) without breaking active caret typing
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) {
      ref.current.textContent = value;
    }
  }, [value, isEditing]);

  if (!isEditing) {
    return <Tag className={className}>{value}</Tag>;
  }

  return (
    <Tag
      ref={ref as never}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={`Edit ${placeholder}`}
      onMouseDown={(e) => {
        e.stopPropagation();
      }}
      onClick={(e) => {
        // Prevent parent buttons/links from triggering while editing text inside them
        e.stopPropagation();
        e.preventDefault();
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
        e.stopPropagation();
      }}
      onKeyUp={(e) => {
        e.stopPropagation();
      }}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent ?? '').replace(/\u00a0/g, ' ').trim();
        if (next !== value) {
          onSave(next);
        }
      }}
      data-placeholder={placeholder}
      className={`${className} outline-none cursor-text rounded-md px-1 -mx-1 transition-all border border-dashed border-gold-400/45 bg-gold-400/[0.06] hover:border-gold-300 focus:border-gold-300 focus:bg-obsidian/85 focus:ring-2 focus:ring-gold-400/35 min-w-[1.5rem] empty:before:content-[attr(data-placeholder)] empty:before:text-nebula/50 empty:before:pointer-events-none`}
    >
      {value}
    </Tag>
  );
}
