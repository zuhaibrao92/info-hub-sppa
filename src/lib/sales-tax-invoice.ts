
import { RecordData } from './firebase/firestore';
import { format } from 'date-fns';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, VerticalAlign, TextRun, AlignmentType, WidthType, BorderStyle, ImageRun, IBorderOptions, UnderlineType, Header, Footer } from 'docx';
import { saveAs } from 'file-saver';
import numWords from 'num-words';

function toTitleCase(str: string) {
    if (!str) return '';
    return str.replace(
      /\w\S*/g,
      (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
}

/**
 * Generates a DOCX Sales Tax Invoice and triggers a download.
 * @param records - An array of RecordData objects for the selected batches.
 */
export const generateSalesTaxInvoice = async (records: RecordData[]) => {
  if (!records || records.length === 0) {
    throw new Error("No records provided for Sales Tax Invoice generation.");
  }
  
  const today = new Date();
  const formattedToday = format(today, 'dd-MM-yyyy');
  const greenLine: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: "00B050" };

  // --- CALCULATIONS ---
  const totalPax = records.reduce((sum, record) => {
    return sum + ((record.enrolled || 0) - (record.drop_out || 0));
  }, 0);

  const totalCost = totalPax * 60000;
  const costWithoutPST = totalCost / 1.16;
  const pstAmount = totalCost - costWithoutPST;
  const totalCostInWords = toTitleCase(numWords(totalCost));


  const doc = new Document({
    sections: [{
      properties: {
        page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1440 } },
      },
      headers: {
        default: new Header({
          children: [
            new Table({
              width: { size: '100%', type: WidthType.PERCENTAGE },
              columnWidths: [30, 70],
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      children: [
                        new Paragraph({ text: "IRM", style: "MainHeader" }),
                        new Paragraph({ text: "Building a Prosperous Pakistan", style: "Tagline" }),
                        new Paragraph({ text: "Licensed Under Section 42 of the Companies Ordinance", style: "Tagline" }),
                      ],
                      borders: { top: { style: BorderStyle.NONE }, bottom: greenLine, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                      verticalAlign: VerticalAlign.CENTER,
                    }),
                    new TableCell({
                      children: [
                        new Paragraph({ text: "IRM – Coordination Office", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "House No. 37-C, Ghaznavi Road,", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "Model Town A, Bahawalpur", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "Tel #062-288-4432", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                      ],
                       borders: { top: { style: BorderStyle.NONE }, bottom: greenLine, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                      verticalAlign: VerticalAlign.CENTER,
                    }),
                  ]
                })
              ]
            })
          ]
        })
      },
       footers: {
        default: new Footer({
            children: [
                new Paragraph({
                    children: [
                        new TextRun({ text: "IRM is registered under section 42 of Companies ordinance 1984", size: 16 }),
                    ],
                    alignment: AlignmentType.CENTER,
                }),
            ]
        })
      },
      children: [
        new Table({
            width: { size: '100%', type: WidthType.PERCENTAGE },
            columnWidths: [70, 30],
            borders: { top: {style: BorderStyle.NONE}, bottom: {style: BorderStyle.NONE}, left: {style: BorderStyle.NONE}, right: {style: BorderStyle.NONE}, insideHorizontal: {style: BorderStyle.NONE}, insideVertical: {style: BorderStyle.NONE} },
            rows: [
                new TableRow({ children: [ new TableCell({ children: [new Paragraph({text: "NTN No: 3604570-5"})] }), new TableCell({ children: [new Paragraph({text: `Invoice No: OUT/SPPAP/IRM/VTO/INV-XXX/2024-25/XXX`, alignment: AlignmentType.RIGHT})]}) ]}),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph({text: "PST No: P3604570-5"})] }), new TableCell({ children: []}) ]}),
            ]
        }),
        new Paragraph({ text: " ", spacing: { after: 200 } }),
        new Paragraph({ text: "SALES TAX INVOICE", alignment: AlignmentType.CENTER, style: 'InvoiceTitle' }),
        new Paragraph({ text: " ", spacing: { after: 200 } }),

        new Table({
            width: { size: '100%', type: WidthType.PERCENTAGE },
            columnWidths: [50, 50],
            borders: { top: {style: BorderStyle.DOUBLE}, bottom: {style: BorderStyle.DOUBLE}, left: {style: BorderStyle.DOUBLE}, right: {style: BorderStyle.DOUBLE}, insideHorizontal: {style: BorderStyle.DOUBLE}, insideVertical: {style: BorderStyle.DOUBLE} },
            rows: [
                new TableRow({ children: [
                    new TableCell({ children: [
                        new Paragraph("CUSTOMER"),
                        new Paragraph({ children: [ new TextRun("Name:"), new TextRun("\tSPPAP PMU Bahawalpur") ] }),
                        new Paragraph({ children: [ new TextRun("Address:"), new TextRun("\tHouse No.15 A/II, Sarwar Shaheed, Road, Model Town A, Bahawalpur") ] }),
                        new Paragraph({ children: [ new TextRun("Telephone:"), new TextRun("\t062 9255540") ] }),
                    ], margins: { left: 100 } }),
                    new TableCell({ children: [
                        new Paragraph({ children: [ new TextRun("Date:"), new TextRun(`\t\t${formattedToday}`) ] }),
                        new Paragraph({ children: [ new TextRun("Training Name:"), new TextRun("\tVocational Training Organization") ] }),
                        new Paragraph({ children: [ new TextRun("Training Duration:"), new TextRun("\t90 Days") ] }),
                    ], margins: { left: 100 } }),
                ]}),
            ]
        }),

        new Paragraph({ text: " ", spacing: { after: 200 } }),
        createSalesTaxTable(totalPax, costWithoutPST, pstAmount, totalCost),
        new Paragraph({ text: " ", spacing: { after: 200 } }),
        new Paragraph({ children: [ new TextRun({ text: `Rupees: ${totalCostInWords} Only.`, bold: true }) ], alignment: AlignmentType.LEFT, spacing: { after: 400 } }),

        new Paragraph({ text: "Yours truly,", spacing: { after: 1200 } }), // Extra spacing for signature
        
        new Table({
             width: { size: '100%', type: WidthType.PERCENTAGE },
             columnWidths: [50, 50],
             borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
             rows: [
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Hasnain Afzal")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Sammar Qureshi,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Finance Manager")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Senior Project Coordinator,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("SPPAP VTO")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("SPPAP VTO")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Institute of Rural Management")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Institute of Rural Management")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Bahawalpur")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Bahawalpur")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
             ]
        })
      ]
    }],
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 } }, // 11pt
      },
      paragraphStyles: [
        { id: "MainHeader", name: "Main Header", run: { font: "Calibri Light", size: 36, bold: true } },
        { id: "Tagline", name: "Tagline", run: { size: 16 } }, // 8pt
        { id: "HeaderAddress", name: "Header Address", run: { size: 20 } }, // 10pt
        { id: "InvoiceTitle", name: "Invoice Title", run: { size: 28, bold: true }, paragraph: { alignment: AlignmentType.CENTER } },
      ],
    },
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `Sales_Tax_Invoice_${format(today, 'yyyy-MM-dd')}.docx`;
  saveAs(blob, fileName);
};


function createSalesTaxTable(totalPax: number, costWithoutPST: number, pstAmount: number, totalCost: number): Table {
    const tableHeader = new TableRow({
        tableHeader: true,
        children: [
            new TableCell({ children: [new Paragraph({ text: "Sr. No.", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Description", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "No of Pax", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Total Cost (Without PST)", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Rate of PST Per Pax (16%)", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Punjab Sale Tax Amount (PST-16%)", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Total Cost (Rs.)", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
        ],
    });

    const dataRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph({text: "1", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph("Training Fee\n(Cost of One Participant is @60,000/-\nIncluding all Govt. Taxes)")], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({text: String(totalPax), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({text: costWithoutPST.toFixed(2), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({text: "16%", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({text: pstAmount.toFixed(2), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({text: totalCost.toLocaleString(), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
        ],
    });
    
    const totalRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph({ text: "Total Fee", bold: true, alignment: AlignmentType.RIGHT })], columnSpan: 6, verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: totalCost.toLocaleString(), bold: true, alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
        ]
    });

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [tableHeader, dataRow, totalRow],
        columnWidths: [5, 25, 10, 15, 15, 15, 15].map(w => w * 95),
    });
}

    