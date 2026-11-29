const fs = require('fs');
const path = require('path');
const {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} = require('docx');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'docs', 'BAO_CAO_7_CHUONG.md');
const outputDir = path.join(root, 'docs', 'bao-cao-agent');
const outputPath = path.join(outputDir, 'BaoCao_DoAn.docx');

const bodySize = 28;
const font = 'Times New Roman';

function cleanInline(value) {
  return value
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

function textRun(value, options = {}) {
  return new TextRun({ text: cleanInline(value), font, size: bodySize, ...options });
}

function paragraph(text, options = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 140, line: 360 },
    children: [textRun(text)],
    ...options,
  });
}

function heading(text, level) {
  const headingLevel = level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;
  return new Paragraph({
    heading: headingLevel,
    keepNext: true,
    spacing: { before: level === 1 ? 320 : 220, after: 120 },
    children: [new TextRun({ text: cleanInline(text), font, bold: true, size: level === 1 ? 32 : 28 })],
  });
}

function tableFromRows(rows) {
  const cells = rows.map((row, rowIndex) => new TableRow({
    cantSplit: true,
    children: row.map((value) => new TableCell({
      width: { size: 100 / row.length, type: WidthType.PERCENTAGE },
      shading: rowIndex === 0 ? { fill: 'D9EAF0' } : undefined,
      margins: { top: 90, bottom: 90, left: 100, right: 100 },
      children: [new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 0, line: 270 },
        children: [new TextRun({ text: cleanInline(value), font, bold: rowIndex === 0, size: 22 })],
      })],
    })),
  }));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: '7F8C8D' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: '7F8C8D' },
      left: { style: BorderStyle.SINGLE, size: 4, color: '7F8C8D' },
      right: { style: BorderStyle.SINGLE, size: 4, color: '7F8C8D' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'B8C5C9' },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'B8C5C9' },
    },
    rows: cells,
  });
}

function parseTable(lines, start) {
  const rows = [];
  let index = start;
  while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) {
    const values = lines[index].trim().replace(/^\||\|$/g, '').split('|').map((value) => value.trim());
    if (!values.every((value) => /^:?-{3,}:?$/.test(value))) rows.push(values);
    index += 1;
  }
  return { table: tableFromRows(rows), next: index };
}

function makeDocument(markdown) {
  const children = [];
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 900, after: 180 },
    children: [new TextRun({ text: 'BÁO CÁO ĐỒ ÁN', font, bold: true, size: 40 })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 180 },
    children: [new TextRun({ text: 'MÔ PHỎNG XE TỰ LÁI KẾT HỢP ADAS', font, bold: true, size: 34 })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 700 },
    children: [new TextRun({ text: 'Dataset đa nhiệm và thực nghiệm tái lập', font, size: 28 })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 180 },
    children: [new TextRun({ text: 'Giảng viên hướng dẫn: [CẦN BỔ SUNG]', font, size: bodySize })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 700 },
    children: [new TextRun({ text: 'Sinh viên: [CẦN BỔ SUNG THÔNG TIN]', font, size: bodySize })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 400 },
    children: [new TextRun({ text: 'Bản dựng Word từ bản thảo ngày 03/11/2026', font, italic: true, size: 24 })],
  }));
  children.push(new PageBreak());
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'MỤC LỤC', font, bold: true, size: 32 })] }));
  children.push(paragraph('Mục lục sẽ được Word cập nhật khi mở tài liệu.', { alignment: AlignmentType.LEFT }));
  children.push(new PageBreak());

  const lines = markdown.replace(/^# Báo cáo:.*\n+/, '').split(/\r?\n/);
  let inCode = false;
  let codeLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim().startsWith('```')) {
      if (inCode) {
        children.push(new Paragraph({
          style: 'No Spacing',
          shading: { fill: 'F1F4F5' },
          spacing: { after: 140, before: 80 },
          children: [new TextRun({ text: codeLines.join('\n'), font: 'Consolas', size: 20 })],
        }));
        codeLines = [];
      }
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) continue;
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
    if (headingMatch) {
      children.push(heading(headingMatch[2], headingMatch[1].length));
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && index + 1 < lines.length && /^\s*\|.*\|\s*$/.test(lines[index + 1])) {
      const parsed = parseTable(lines, index);
      children.push(parsed.table);
      children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
      index = parsed.next - 1;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      children.push(new Paragraph({
        bullet: { level: 0 },
        spacing: { after: 100, line: 330 },
        children: [textRun(line.replace(/^\s*[-*]\s+/, ''))],
      }));
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      children.push(new Paragraph({
        numbering: { reference: 'numbered-list', level: 0 },
        spacing: { after: 100, line: 330 },
        children: [textRun(line.replace(/^\s*\d+\.\s+/, ''))],
      }));
      continue;
    }
    children.push(paragraph(line));
  }

  return new Document({
    creator: 'GitHub Copilot',
    title: 'Báo cáo đồ án mô phỏng xe tự lái kết hợp ADAS',
    description: 'Báo cáo được dựng lại từ bản thảo BAO_CAO_7_CHUONG.md',
    styles: {
      default: {
        document: { run: { font, size: bodySize }, paragraph: { spacing: { line: 360, after: 140 } } },
      },
    },
    numbering: {
      config: [{ reference: 'numbered-list', levels: [{ level: 0, format: 'decimal', text: '%1.', alignment: AlignmentType.LEFT }], }],
    },
    sections: [{
      page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1800 } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Báo cáo đồ án CNOTS', font, size: 20, color: '666666' })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Trang ', font, size: 20 }), new TextRun({ children: [PageNumber.CURRENT], font, size: 20 })] })] }) },
      children,
    }],
  });
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const markdown = fs.readFileSync(sourcePath, 'utf8');
  const doc = makeDocument(markdown);
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);
  console.log(JSON.stringify({ source: sourcePath, output: outputPath, bytes: buffer.length }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });