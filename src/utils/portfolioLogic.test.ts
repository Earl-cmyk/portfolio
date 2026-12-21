import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeExternalUrl,
  slugifyTitle,
  buildCalendarMonthGrid,
  redactCalendarEventForPublic,
  validateInquiryInput,
  formatPhpUnitPrice,
  isAllowedUploadFilename,
} from './portfolioLogic';

test('sanitizeExternalUrl blocks dangerous schemes and accepts safe URLs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('//evil.example/file'), '');
  assert.equal(sanitizeExternalUrl('https://github.com/example/repo'), 'https://github.com/example/repo');
  assert.equal(sanitizeExternalUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeExternalUrl('/uploads/doc.pdf'), '/uploads/doc.pdf');
});

test('slugifyTitle normalizes editorial titles safely', () => {
  assert.equal(slugifyTitle('TradeGuard AI — Paper Trading!'), 'tradeguard-ai-paper-trading');
  assert.equal(slugifyTitle('   '), 'item');
});

test('buildCalendarMonthGrid generates balanced weeks and attaches multi-day events', () => {
  const grid = buildCalendarMonthGrid(
    2026,
    11, // December 2026
    [
      {
        id: 1,
        title: 'Sprint Window',
        eventDate: '2026-12-20',
        endDate: '2026-12-22',
        status: 'scheduled',
        publicSummary: 'Active project delivery window',
        isPublic: true,
      },
    ],
    '2026-12-20',
  );
  assert.equal(grid.length % 7, 0);
  const dec20 = grid.find((c) => c.dateKey === '2026-12-20');
  const dec22 = grid.find((c) => c.dateKey === '2026-12-22');
  const dec23 = grid.find((c) => c.dateKey === '2026-12-23');
  assert.ok(dec20?.isToday);
  assert.equal(dec20?.events.length, 1);
  assert.equal(dec22?.events.length, 1);
  assert.equal(dec23?.events.length, 0);
});

test('redactCalendarEventForPublic strips privateNotes and masks private events', () => {
  const priv = redactCalendarEventForPublic({
    id: 9,
    title: 'Client Contract Review',
    eventDate: '2026-12-24',
    endDate: '',
    status: 'busy',
    publicSummary: 'Private appointment',
    privateNotes: 'Confidential phone number 0917...',
    isPublic: false,
  });
  assert.equal('privateNotes' in priv, false);
  assert.equal(priv.title, 'Busy');
  assert.equal(priv.publicSummary, 'Reserved schedule block');

  const pub = redactCalendarEventForPublic({
    id: 10,
    title: 'Open Consultation Hours',
    eventDate: '2026-12-26',
    endDate: '',
    status: 'consultation',
    publicSummary: 'Available for project scoping',
    privateNotes: 'Admin reminder only',
    isPublic: true,
  });
  assert.equal('privateNotes' in pub, false);
  assert.equal(pub.title, 'Open Consultation Hours');
});

test('validateInquiryInput rejects invalid entries and accepts valid submissions', () => {
  const invalid = validateInquiryInput({
    clientName: 'A',
    clientEmail: 'not-an-email',
    serviceCategory: '',
    projectDescription: 'Too short',
    referenceLinks: 'javascript:alert(1)',
  });
  assert.ok(invalid.clientName);
  assert.ok(invalid.clientEmail);
  assert.ok(invalid.serviceCategory);
  assert.ok(invalid.projectDescription);
  assert.ok(invalid.referenceLinks);

  const valid = validateInquiryInput({
    clientName: 'Maria Santos',
    clientEmail: 'maria@example.com',
    serviceCategory: 'Website Development',
    projectDescription: 'Looking to commission a clean responsive editorial website.',
    referenceLinks: 'https://example.com/brief',
  });
  assert.equal(Object.keys(valid).length, 0);
});

test('formatPhpUnitPrice and upload extension allowlist work cleanly', () => {
  assert.equal(formatPhpUnitPrice('12.5'), '₱12.50');
  assert.equal(formatPhpUnitPrice(null), 'By inquiry');
  assert.equal(isAllowedUploadFilename('paper.pdf'), true);
  assert.equal(isAllowedUploadFilename('draft.docx'), true);
  assert.equal(isAllowedUploadFilename('cover.webp'), true);
  assert.equal(isAllowedUploadFilename('shell.php'), false);
  assert.equal(isAllowedUploadFilename('script.svg'), false);
});
