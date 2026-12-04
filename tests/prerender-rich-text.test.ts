// @vitest-environment node
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { richText } from '../scripts/lib/rich-text.js';
import { INDEXABLE_AND_APP_PATHS } from '../functions/generated-routes';
import { loadAllNotices } from '../scripts/lib/notices.js';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('crawler page text', () => {
  it('turns Markdown bold into <strong> and drops stray marks', () => {
    expect(richText('공격력 **20%** 증가\n**치명타', escape)).toBe('공격력 <strong>20%</strong> 증가<br/>치명타');
    expect(richText('==강조== 문장', escape)).toBe('강조 문장');
  });

  it('escapes HTML before adding tags', () => {
    expect(richText('**<b>**', escape)).toBe('<strong>&lt;b&gt;</strong>');
  });
});

describe('notices stay out of search', () => {
  it('keeps notices out of the sitemap but reachable as edge routes', () => {
    const blogSitemap = fs.readFileSync(path.join(process.cwd(), 'public', 'sitemap-blog.xml'), 'utf8');
    expect(blogSitemap).not.toContain('/notices');
    expect(INDEXABLE_AND_APP_PATHS.has('/notices')).toBe(true);
    loadAllNotices(process.cwd()).forEach(notice => expect(INDEXABLE_AND_APP_PATHS.has(`/notices/${notice.id}`)).toBe(true));
  });
});
