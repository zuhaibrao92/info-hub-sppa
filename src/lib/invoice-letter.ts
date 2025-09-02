
import { RecordData } from './firebase/firestore';
import { format } from 'date-fns';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, VerticalAlign, TextRun, AlignmentType, WidthType, BorderStyle, ImageRun, IBorderOptions, UnderlineType, Header, Footer } from 'docx';
import { saveAs } from 'file-saver';
import numWords from 'num-words';

function toTitleCase(str: string) {
    return str.replace(
      /\w\S*/g,
      (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
}

/**
 * Generates a DOCX invoice letter and triggers a download.
 * @param records - An array of RecordData objects for the selected batches.
 */
export const generateInvoiceLetter = async (records: RecordData[]) => {
  if (!records || records.length === 0) {
    throw new Error("No records provided for invoice letter generation.");
  }
  
  // const logoResponse = await fetch("https://firebasestorage.googleapis.com/v0/b/vto-sppap-info-hub-ryv6b.appspot.com/o/logo.png?alt=media&token=80d0d869-9521-4a53-8515-9781643c533c");
  // if (!logoResponse.ok) {
  //   throw new Error("Failed to fetch the logo image.");
  // }
  // const logoBuffer = await logoResponse.arrayBuffer();
  
  const today = new Date();
  const formattedToday = format(today, 'dd-MM-yyyy');

  const greenLine: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: "00B050" };

  const totalCost = records.reduce((sum, record) => {
    const passedOutPax = (record.enrolled || 0) - (record.drop_out || 0);
    return sum + (passedOutPax * 60000);
  }, 0);
  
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
                        // new Paragraph({
                        //   children: [new ImageRun({ data: logoBuffer, transformation: { width: 150, height: 45 } })],
                        // }),
                        new Paragraph({ text: "Licensed Under Section 42 of the Companies Ordinance", style: "Tagline" }),
                      ],
                      borders: { top: { style: BorderStyle.NONE }, bottom: greenLine, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                      verticalAlign: VerticalAlign.CENTER,
                    }),
                    new TableCell({
                      children: [
                        new Paragraph({ text: "IRM – Coordination Office", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "House No.37-C, Ghaznavi Road, Model Town A,", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "Bahawalpur. Pakistan", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
                        new Paragraph({ text: "Tel # 062-2884432", alignment: AlignmentType.RIGHT, style: 'HeaderAddress' }),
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
                        new TextRun({ text: "IRM is registered under section 42 of Companies Ordinance 1984", size: 16 }),
                    ],
                    alignment: AlignmentType.CENTER,
                }),
                new Table({ // Using a table for the bottom graphic to control width
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    columnWidths: [70, 30], // Adjust as needed
                     borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
                    rows: [ new TableRow({ children: [ new TableCell({ children: [new Paragraph('')], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } }, }), new TableCell({ children: [ new Paragraph({ text: " ", style: "FooterGraphic" })], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },}) ] })]
                })
            ]
        })
      },
      children: [
        new Paragraph({ text: " ", spacing: { after: 200 } }),
        new Table({
            width: { size: '100%', type: WidthType.PERCENTAGE },
            columnWidths: [60, 40],
            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
            rows: [
                new TableRow({
                    children: [
                        new TableCell({
                            children: [ new Paragraph({ text: `Ref No: OUT/SPPAP/IRM/VTO/INV-XXX/2024-25/XXX`, style: 'DefaultText' }) ],
                            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                        }),
                        new TableCell({
                            children: [ new Paragraph({ text: `Date:${formattedToday}`, style: 'DefaultText', alignment: AlignmentType.RIGHT }) ],
                            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                        })
                    ]
                }),
                 new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph("The Project Director,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }),
                        new TableCell({ children: [new Paragraph("NTN No:3604570-5", { alignment: AlignmentType.RIGHT })], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } })
                    ]
                }),
                 new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph("Southern Punjab Poverty Alleviation Project (SPPAP),")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }),
                        new TableCell({ children: [new Paragraph("PST No: P3604570-5", { alignment: AlignmentType.RIGHT })], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } })
                    ]
                }),
                 new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph("IFAD-Assisted, PMU Bahawalpur.")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }),
                        new TableCell({ children: [new Paragraph("")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } })
                    ]
                })
            ]
        }),
        new Paragraph({ text: " ", spacing: { after: 200 } }),
        new Paragraph({ children: [ new TextRun({ text: "SUBJECT: ", bold: true }), new TextRun({ text: "TRAINING FEE CLAIM / BILL", bold: true, underline: { type: UnderlineType.SINGLE } }) ], spacing: { after: 200 } }),
        new Paragraph({ text: "Dear Sir,", spacing: { after: 200 } }),
        new Paragraph({ text: "Kindly find enclosed trade wise completed case for Training Fee reimbursement documents for transfer the of Training Fee of following completed trades as mentioned below amount (including all Govt. Taxes):-", alignment: AlignmentType.JUSTIFIED, spacing: { after: 200 } }),
        createInvoiceTable(records),
        new Paragraph({ text: " ", spacing: { after: 200 } }),
        new Paragraph({ children: [ new TextRun({ text: `(Rupee: ${totalCostInWords} Only).`, bold: true }) ], alignment: AlignmentType.LEFT, spacing: { after: 200 } }),
        new Paragraph({ text: "You are requested to please transfer the amount in our below given IRM bank account.", spacing: { after: 400 } }),

        new Table({
            width: { size: '100%', type: WidthType.PERCENTAGE },
            columnWidths: [25, 75],
            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
            rows: [
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Account Title:")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Institute of Rural Management")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Account Number:")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("0000020010682536")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Bank Address:")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("NRSP University Road bahawalpur")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
            ]
        }),

        new Paragraph({ text: "Submitted for your kind consideration please.", spacing: { after: 600, before: 400 } }),
        
        new Table({
             width: { size: '100%', type: WidthType.PERCENTAGE },
             columnWidths: [50, 50],
             borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
             rows: [
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Submitted By,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Verified By,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph({text: " ", spacing: {after: 800}})], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph({text: " ", spacing: {after: 800}})], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Hasnain Afzal")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Sammar Qureshi,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("Manager Finance")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("Project Coordinator,")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph("SPPAP-VTO")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }), new TableCell({ children: [new Paragraph("SPPAP-VTO")], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } } }) ] }),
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
        { id: "Tagline", name: "Tagline", run: { size: 16 } }, // 8pt
        { id: "HeaderAddress", name: "Header Address", run: { size: 20 } }, // 10pt
        { id: "DefaultText", name: "Default Text", run: { font: "Calibri", size: 22 } },
        { id: "FooterGraphic", name: "Footer Graphic", run: { color: "FFFFFF" } },
      ],
    },
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `Invoice_Letter_${format(today, 'yyyy-MM-dd')}.docx`;
  saveAs(blob, fileName);
};


function createInvoiceTable(records: RecordData[]): Table {
    const totalPax = records.reduce((sum, record) => sum + ((record.enrolled || 0) - (record.drop_out || 0)), 0);
    const totalCost = records.reduce((sum, record) => {
        const passedOutPax = (record.enrolled || 0) - (record.drop_out || 0);
        return sum + (passedOutPax * 60000);
    }, 0);

    const headerRow = new TableRow({
        tableHeader: true,
        children: [
            new TableCell({ children: [new Paragraph({ text: "Sr. No.", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Trade Name", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Trade Code", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Start Date", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "End Date", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "District", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "No. of Pax", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Rate Per Pax", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Total Cost (Rs.)", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
        ],
    });

    const dataRows = records.map((rec, index) => {
        const passedOutPax = (rec.enrolled || 0) - (rec.drop_out || 0);
        const cost = passedOutPax * 60000;
        return new TableRow({
            children: [
                new TableCell({ children: [new Paragraph(String(index + 1))] }),
                new TableCell({ children: [new Paragraph(rec.trade_name)] }),
                new TableCell({ children: [new Paragraph(rec.centre_code)] }),
                new TableCell({ children: [new Paragraph(rec.start_date ? format(new Date(rec.start_date), 'dd-MM-yyyy') : '')] }),
                new TableCell({ children: [new Paragraph(rec.end_date ? format(new Date(rec.end_date), 'dd-MM-yyyy') : '')] }),
                new TableCell({ children: [new Paragraph(rec.district)] }),
                new TableCell({ children: [new Paragraph(String(passedOutPax))] }),
                new TableCell({ children: [new Paragraph("60,000")] }),
                new TableCell({ children: [new Paragraph(cost.toLocaleString())] }),
            ],
        });
    });

    const totalRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph({ text: "Total", bold: true, alignment: AlignmentType.RIGHT })], columnSpan: 6 }),
            new TableCell({ children: [new Paragraph({ text: String(totalPax), bold: true })] }),
            new TableCell({ children: [new Paragraph({ text: "--", bold: true, alignment: AlignmentType.CENTER })] }),
            new TableCell({ children: [new Paragraph({ text: totalCost.toLocaleString(), bold: true })] }),
        ]
    });

    return new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows, totalRow],
    });
}
