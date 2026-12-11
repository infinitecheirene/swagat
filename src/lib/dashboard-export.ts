export interface DashboardExportData {
  keyMetrics: {
    totalRevenue: number
    totalOrders: number
    averageOrderValue: number
    totalCustomers: number
    growthRate: number
  }
  revenueData: Array<{ date: string; revenue: number; orders: number }>
  orderStatusData: Array<{ status: string; count: number; percentage: number }>
  paymentMethodData: Array<{ method: string; count: number; percentage: number }>
  popularProducts: Array<{
    name: string
    orders: number
    revenue: number
    category: string
    is_spicy: boolean
  }>
  categoryData: Array<{ category: string; orders: number; revenue: number }>
}

export interface DashboardExportRange {
  start: string
  end: string
}

export type DashboardExportFormat = "pdf" | "word" | "excel"

const currency = (amount: number) =>
  `PHP ${amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function saveFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function fileName(range: DashboardExportRange, extension: string) {
  return `swagat-dashboard-${range.start}-to-${range.end}.${extension}`
}

function summaryRows(data: DashboardExportData): string[][] {
  return [
    ["Total revenue", currency(data.keyMetrics.totalRevenue)],
    ["Orders", data.keyMetrics.totalOrders.toLocaleString()],
    ["Average order value", currency(data.keyMetrics.averageOrderValue)],
    ["Customers", data.keyMetrics.totalCustomers.toLocaleString()],
    ["Revenue growth vs previous period", `${data.keyMetrics.growthRate}%`],
  ]
}

function exportRows(data: DashboardExportData) {
  return {
    revenue: data.revenueData.map((row) => [row.date, row.revenue, row.orders]),
    statuses: data.orderStatusData.map((row) => [row.status, row.count, row.percentage]),
    payments: data.paymentMethodData.map((row) => [row.method, row.count, row.percentage]),
    products: data.popularProducts.map((row) => [
      row.name,
      row.category,
      row.orders,
      row.revenue,
      row.is_spicy ? "Yes" : "No",
    ]),
    categories: data.categoryData.map((row) => [row.category, row.orders, row.revenue]),
  }
}

async function exportPdf(data: DashboardExportData, range: DashboardExportRange) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])
  const pdf = new jsPDF()
  const rows = exportRows(data)
  const addTablePage = (title: string, headers: string[], body: string[][]) => {
    pdf.addPage()
    pdf.setFontSize(16)
    pdf.text(title, 40, 42)
    autoTable(pdf, {
      startY: 58,
      head: [headers],
      body,
      margin: { left: 40, right: 40 },
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [55, 10, 6] },
    })
  }

  pdf.setProperties({ title: "Swagat dashboard report", subject: `${range.start} to ${range.end}` })
  pdf.setFontSize(20)
  pdf.text("Swagat dashboard report", 40, 48)
  pdf.setFontSize(11)
  pdf.text(`Reporting period: ${range.start} to ${range.end}`, 40, 68)
  autoTable(pdf, {
    startY: 88,
    head: [["Metric", "Value"]],
    body: summaryRows(data),
    margin: { left: 40, right: 40 },
    styles: { fontSize: 10, cellPadding: 7 },
    headStyles: { fillColor: [55, 10, 6] },
  })

  addTablePage("Revenue by day", ["Date", "Revenue", "Orders"], rows.revenue.map((row) => row.map(String)))
  addTablePage("Order status", ["Status", "Orders", "Share (%)"], rows.statuses.map((row) => row.map(String)))
  addTablePage("Payment methods", ["Method", "Orders", "Share (%)"], rows.payments.map((row) => row.map(String)))
  addTablePage(
    "Best sellers",
    ["Product", "Category", "Orders", "Revenue", "Spicy"],
    rows.products.map((row) => row.map(String)),
  )
  addTablePage("Revenue by category", ["Category", "Orders", "Revenue"], rows.categories.map((row) => row.map(String)))
  pdf.save(fileName(range, "pdf"))
}

async function exportWord(data: DashboardExportData, range: DashboardExportRange) {
  const { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } =
    await import("docx")
  const rows = exportRows(data)
  const makeTable = (headers: string[], body: (string | number)[][]) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: headers.map(
            (text) =>
              new TableCell({
                shading: { fill: "370A06" },
                children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF" })] })],
              }),
          ),
        }),
        ...body.map(
          (row) =>
            new TableRow({
              children: row.map(
                (value) => new TableCell({ children: [new Paragraph(String(value))] }),
              ),
            }),
        ),
      ],
    })

  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: "Swagat dashboard report", heading: HeadingLevel.TITLE }),
          new Paragraph(`Reporting period: ${range.start} to ${range.end}`),
          new Paragraph({ text: "Key metrics", heading: HeadingLevel.HEADING_1 }),
          makeTable(["Metric", "Value"], summaryRows(data)),
          new Paragraph({ text: "Revenue by day", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          makeTable(["Date", "Revenue", "Orders"], rows.revenue),
          new Paragraph({ text: "Order status", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          makeTable(["Status", "Orders", "Share (%)"], rows.statuses),
          new Paragraph({ text: "Payment methods", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          makeTable(["Method", "Orders", "Share (%)"], rows.payments),
          new Paragraph({ text: "Best sellers", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          makeTable(["Product", "Category", "Orders", "Revenue", "Spicy"], rows.products),
          new Paragraph({ text: "Revenue by category", heading: HeadingLevel.HEADING_1, pageBreakBefore: true }),
          makeTable(["Category", "Orders", "Revenue"], rows.categories),
        ],
      },
    ],
  })

  saveFile(
    await Packer.toBlob(document),
    fileName(range, "docx"),
  )
}

async function exportExcel(data: DashboardExportData, range: DashboardExportRange) {
  const { default: ExcelJS } = await import("exceljs")
  const workbook = new ExcelJS.Workbook()
  const rows = exportRows(data)

  const addWorksheet = (name: string, headers: string[], body: (string | number)[][]) => {
    const worksheet = workbook.addWorksheet(name)
    worksheet.addRow(headers)
    body.forEach((row) => worksheet.addRow(row))
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } }
    worksheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF370A06" } }
    worksheet.columns.forEach((column) => {
      column.width = Math.min(Math.max(column.header?.length ?? 12, 12), 32)
    })
    return worksheet
  }

  const summary = addWorksheet("Summary", ["Metric", "Value"], [
    ["Reporting period", `${range.start} to ${range.end}`],
    ["Total revenue", data.keyMetrics.totalRevenue],
    ["Orders", data.keyMetrics.totalOrders],
    ["Average order value", data.keyMetrics.averageOrderValue],
    ["Customers", data.keyMetrics.totalCustomers],
    ["Revenue growth (%)", data.keyMetrics.growthRate],
  ])
  summary.getCell("B3").numFmt = '"₱"#,##0.00'
  summary.getCell("B5").numFmt = '"₱"#,##0.00'

  const revenue = addWorksheet("Revenue by day", ["Date", "Revenue", "Orders"], rows.revenue)
  revenue.getColumn(2).numFmt = '"₱"#,##0.00'
  const statuses = addWorksheet("Order status", ["Status", "Orders", "Share (%)"], rows.statuses)
  statuses.getColumn(3).numFmt = "0.0"
  const payments = addWorksheet("Payment methods", ["Method", "Orders", "Share (%)"], rows.payments)
  payments.getColumn(3).numFmt = "0.0"
  const products = addWorksheet("Best sellers", ["Product", "Category", "Orders", "Revenue", "Spicy"], rows.products)
  products.getColumn(4).numFmt = '"₱"#,##0.00'
  const categories = addWorksheet("Revenue by category", ["Category", "Orders", "Revenue"], rows.categories)
  categories.getColumn(3).numFmt = '"₱"#,##0.00'

  const buffer = await workbook.xlsx.writeBuffer()
  saveFile(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    fileName(range, "xlsx"),
  )
}

export async function exportDashboardReport(
  format: DashboardExportFormat,
  data: DashboardExportData,
  range: DashboardExportRange,
) {
  if (format === "pdf") return exportPdf(data, range)
  if (format === "word") return exportWord(data, range)
  return exportExcel(data, range)
}
