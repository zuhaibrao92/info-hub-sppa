
import { RecordData } from './firebase/firestore';
import { format } from 'date-fns';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, VerticalAlign, TextRun, AlignmentType, WidthType, BorderStyle, ImageRun, IBorderOptions, UnderlineType, Header } from 'docx';
import { saveAs } from 'file-saver';

// Base64 encoded logo image
const logoBase64 = "iVBORw0KGgoAAAANSUhEUgAAAQcAAABACAYAAACn8yD5AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAFESURBVHic7dJBDQAgEMDAhH8L/6Y9E+iZNq0uJgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAIAAAQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgA==";

/**
 * Generates a DOCX submission letter and triggers a download.
 * @param records - An array of RecordData objects for the submitted batches.
 */
export const generateSubmissionLetter = async (records: RecordData[]) => {
  if (!records || records.length === 0) {
    console.error("No records provided for submission letter.");
    return;
  }

  const today = format(new Date(), 'dd-MM-yyyy');
  const totalBatches = records.length.toString().padStart(2, '0');
  
  const greenLine: IBorderOptions = { style: BorderStyle.SINGLE, size: 4, color: "00B050" };

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
            children: [
                new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    columnWidths: [2500, 7000],
                    borders: { bottom: greenLine, top: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
                    rows: [
                        new TableRow({
                            children: [
                                new TableCell({
                                    children: [
                                        new Paragraph({
                                            children: [ new ImageRun({ data: logoBase64, transformation: { width: 200, height: 60 } }) ]
                                        }),
                                        new Paragraph({ text: "Building a Prosperous Pakistan", style: "Tagline" }),
                                        new Paragraph({ text: "Licensed Under Section 42 of the Companies Ordinance", style: "Tagline" }),
                                    ],
                                    verticalAlign: VerticalAlign.CENTER,
                                }),
                                new TableCell({
                                    children: [
                                        new Paragraph({ text: "IRM – Coordination Office", alignment: AlignmentType.RIGHT }),
                                        new Paragraph({ text: "CB No. 479/Ghaznavi Road", alignment: AlignmentType.RIGHT }),
                                        new Paragraph({ text: "Model Town A, Bahawalpur.", alignment: AlignmentType.RIGHT }),
                                        new Paragraph({ text: "Pakistan", alignment: AlignmentType.RIGHT }),
                                        new Paragraph({ text: "Tel: +92 62 2884432", alignment: AlignmentType.RIGHT }),
                                    ],
                                    verticalAlign: VerticalAlign.CENTER,
                                }),
                            ]
                        })
                    ]
                })
            ]
        })
      },
      children: [
        new Paragraph({ text: " ", spacing: { after: 200 } }), // Spacer

        // --- Ref and Date ---
        new Paragraph({
            children: [
                new TextRun({ text: `Ref No: Out/SPPAP/IRM-VTO-621/25`, bold: true, underline: { type: UnderlineType.SINGLE} }),
                new TextRun("\t\t\t\t\t\t\t\t"),
                new TextRun({ text: `Date: ${today}`, bold: true, underline: { type: UnderlineType.SINGLE} })
            ],
            spacing: { after: 200 }
        }),
        
        // --- Recipient ---
        new Paragraph({ text: "The Project Director,", spacing: { after: 100 } }),
        new Paragraph({ text: "Southern Punjab Poverty Alleviation Project (SPPAP)", spacing: { after: 100 } }),
        new Paragraph({ text: "PMU Bahawalpur.", spacing: { after: 200 } }),

        // --- Subject ---
        new Paragraph({
            children: [
                new TextRun({ text: "Subject: ", bold: true }),
                new TextRun({ text: `VTO-Approval Request for ${totalBatches} Trainings Batches Under SPPAP`, bold: true, underline: { type: UnderlineType.SINGLE } }),
            ],
            spacing: { after: 200 }
        }),

        // --- Body ---
        new Paragraph({ text: "Respected Sir,", spacing: { after: 100 } }),
        new Paragraph({ text: "Greetings!", spacing: { after: 200 } }),
        new Paragraph({
            text: "This is for your kind information and to request approval that IRM intends to conduct different VTO trainings. In this regard, your kind approval is required along with training start & end date to initiate the said training centers. Details of training center is given below along with UC, No. of Participants, Gender and District",
            spacing: { after: 200 },
            alignment: AlignmentType.JUSTIFIED,
        }),

        // --- Table ---
        ...createBatchesTable(records),

        // --- Note ---
        new Paragraph({
            children: [
                new TextRun({ text: "Note: ", bold: true }),
                new TextRun("Participant's approval list, NRSP need Identification sheet, pre-arrangements and instructors' documents are attached herewith for your consideration and necessary action."),
            ],
            spacing: { before: 200, after: 400 }
        }),

        // --- Closing ---
        new Paragraph({ text: "With Good Wishes!", spacing: { after: 600 } }),

        new Paragraph({ text: "Sammar Qureshi" }),
        new Paragraph({ text: "Sr. Project Coordinator" }),
        new Paragraph({ text: "SPPAP-VTO Project" }),
        new Paragraph({ text: "Institute of Rural Management" }),
        new Paragraph({ text: "Bahawalpur", spacing: { after: 600 } }),
        
        // --- CC Section ---
        new Paragraph({ text: "CC:", underline: { type: UnderlineType.SINGLE } }),
        new Paragraph({ text: "01. Training & Enterprise Specialist (PMU-BPPAP)" }),
        new Paragraph({ text: "02. Record File." }),
      ],
    }],
    styles: {
        paragraphStyles: [
            {
                id: "Tagline",
                name: "Tagline",
                basedOn: "Normal",
                next: "Normal",
                run: {
                    size: 16, // 8pt
                },
            },
        ],
    }
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `Submission_Letter_${format(new Date(), 'yyyy-MM-dd')}.docx`;
  saveAs(blob, fileName);
};


function createBatchesTable(records: RecordData[]): (Table | Paragraph)[] {
    if (!records || records.length === 0) {
        return [new Paragraph({ text: "No batches were selected for submission." })];
    }
    const totalParticipants = records.reduce((sum, record) => sum + (record.proposed_pax || 0), 0);

    const headerRow = new TableRow({
        children: [
            new TableCell({ children: [new Paragraph({ text: "Sr #", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Trade Name", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Pax", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Gender", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Duration", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Venue", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "U/C", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "Tehsil", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph({ text: "District", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
        ],
        tableHeader: true,
    });

    const dataRows = records.map((rec, index) => {
        return new TableRow({
            children: [
                new TableCell({ children: [new Paragraph({ text: (index + 1).toString(), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({
                    children: [
                        new Paragraph({ text: rec.trade_name, alignment: AlignmentType.CENTER }),
                        new Paragraph({ text: rec.centre_code, alignment: AlignmentType.CENTER }),
                    ],
                    verticalAlign: VerticalAlign.CENTER,
                }),
                new TableCell({ children: [new Paragraph({ text: (rec.proposed_pax || 0).toString(), alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: rec.gender || '', alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: "90 Days", alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: rec.centre_venue_location || '', alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: rec.union_council || '', alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: rec.tehsil || '', alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
                new TableCell({ children: [new Paragraph({ text: rec.district || '', alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            ],
        });
    });

    const totalRow = new TableRow({
        children: [
            new TableCell({
                children: [new Paragraph({ text: "Total Participants", bold: true, alignment: AlignmentType.RIGHT })],
                columnSpan: 2,
                verticalAlign: VerticalAlign.CENTER,
            }),
            new TableCell({ children: [new Paragraph({ text: totalParticipants.toString(), bold: true, alignment: AlignmentType.CENTER })], verticalAlign: VerticalAlign.CENTER }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
            new TableCell({ children: [new Paragraph('')], columnSpan: 1 }),
        ],
    });


    const table = new Table({
        rows: [headerRow, ...dataRows, totalRow],
        width: {
            size: 100,
            type: WidthType.PERCENTAGE,
        },
        columnWidths: [5, 20, 7, 10, 10, 13, 12, 13, 10].map(w => w * 95),
    });

    return [table];
}
