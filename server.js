// server.ts
import express from "express";
import fs3 from "node:fs";
import path3 from "node:path";
import crypto2 from "node:crypto";

// lib/db/sqlite.ts
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// lib/templates/sectors.ts
var CONSTITUTION_LABELS = {
  PROPRIETORSHIP: "Proprietorship",
  PARTNERSHIP: "Partnership Firm",
  LLP: "Limited Liability Partnership (LLP)",
  PRIVATE_LIMITED: "Private Limited Company",
  PUBLIC_LIMITED: "Public Limited Company",
  OPC: "One Person Company (OPC)",
  HUF: "Hindu Undivided Family (HUF)",
  SOCIETY: "Society",
  TRUST: "Trust",
  OTHER: "Other"
};
var PROPOSAL_NATURE_LABELS = {
  NEW_BUSINESS: "New Business",
  EXPANSION: "Expansion of Existing Business",
  MODERNISATION_DIVERSIFICATION: "Modernisation / Diversification",
  WORKING_CAPITAL: "Working Capital Requirement",
  TERM_LOAN: "Term Loan Requirement",
  TERM_LOAN_AND_WC: "Term Loan and Working Capital Requirement"
};
var SECTOR_TEMPLATES = {
  MANUFACTURING: {
    category: "MANUFACTURING",
    label: "Manufacturing",
    shortLabel: "Manufacturing",
    summary: "Installed production capacity, capacity utilisation, raw material consumption, machinery and factory overheads.",
    itemModuleTitle: "Products Manufactured & Installed Capacity",
    itemNameLabel: "Product Name",
    unitPlaceholder: "MT / Units / Kg",
    capacityLabel: "Installed Annual Capacity",
    utilisationLabel: "Capacity Utilisation (%)",
    sellingPriceLabel: "Selling Price / Unit (\u20B9)",
    directCostLabel: "Direct Material Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Installed Annual Capacity \xD7 Capacity Utilisation (%) \xD7 Selling Price per Unit",
    customFields: [
      { key: "shiftPattern", label: "Working Shifts & Days per Year", placeholder: "e.g., 1 shift / 300 days per year" },
      { key: "powerRequirement", label: "Connected Power Load (kVA / HP)", placeholder: "Enter sanctioned or proposed load" },
      { key: "waterRequirement", label: "Water & Effluent Requirement", placeholder: "Enter daily requirement and treatment setup" },
      { key: "pollutionApprovals", label: "Pollution Control / Factory Approvals", placeholder: "CTE / CTO or Factory Act applicability" }
    ],
    standardIntroParagraph: "The enterprise operates in the manufacturing sector, undertaking conversion of raw materials and inputs into finished goods using plant, machinery, and skilled/semi-skilled manpower. [Complete specific product range, end-use applications, and unit specifications here.]",
    standardTechnicalParagraph: "Production is planned based on the installed machinery capacity and expected utilisation schedule entered in the Operational Details module. Raw material consumption, power, labour, and factory overheads are linked strictly to user-entered assumptions.",
    standardMarketParagraph: "[Enter verified market demand observations, target industrial/retail buyers, geographical distribution, and confirmed orders or enquiries, if any.]",
    suggestedMilestones: [
      "Land / Factory Premises Arrangement",
      "Civil Work & Shed Readiness",
      "Machinery Procurement & Delivery",
      "Installation & Commissioning",
      "Statutory Registrations & Approvals",
      "Manpower Recruitment",
      "Trial Production",
      "Commercial Production Commencement"
    ],
    defaultExpensePresets: [
      { key: "rawMaterial", label: "Raw Material Consumption", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "powerFuel", label: "Power & Fuel", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "directLabour", label: "Direct Wages & Labour", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "staffSalaries", label: "Administrative Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "factoryRent", label: "Factory / Premises Rent", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "repairs", label: "Repairs & Maintenance", group: "OPERATING", method: "PERCENT_OF_REVENUE" },
      { key: "adminExp", label: "Administrative & Office Expenses", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "sellingExp", label: "Selling, Freight & Distribution", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  TRADING: {
    category: "TRADING",
    label: "Trading",
    shortLabel: "Trading",
    summary: "Products traded, purchase cost, gross sales margin, inventory holding cycle, supplier and customer credit periods.",
    itemModuleTitle: "Traded Product Categories & Sales Volume",
    itemNameLabel: "Product Category",
    unitPlaceholder: "Units / Boxes / Tons",
    capacityLabel: "Expected Annual Sales Qty",
    utilisationLabel: "Achievement Factor (%)",
    sellingPriceLabel: "Selling Price / Unit (\u20B9)",
    directCostLabel: "Purchase Price / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Expected Annual Sales Quantity \xD7 Achievement Factor (%) \xD7 Selling Price per Unit",
    customFields: [
      { key: "tradingModel", label: "Trading Model", placeholder: "Wholesale / Retail / Distribution / Import-Export" },
      { key: "keySuppliers", label: "Key Suppliers / Principals", placeholder: "Enter authorised distributorships or suppliers" },
      { key: "storageFacility", label: "Warehouse / Godown Area", placeholder: "Enter area in sq. ft. and location" },
      { key: "distributionFleet", label: "Distribution Arrangement", placeholder: "Own delivery vehicles or third-party transporters" }
    ],
    standardIntroParagraph: "The enterprise is engaged in wholesale/retail trading and distribution of goods procured from suppliers and sold to commercial or retail customers. [Specify exact product lines, brands dealt with, and business model.]",
    standardTechnicalParagraph: "Working capital requirements depend on inventory holding periods, supplier credit terms, and customer receivable cycles entered in the Financial Assumptions section.",
    standardMarketParagraph: "[Enter target trade territories, customer segments, competitive landscape, and dealer/buyer network details as applicable.]",
    suggestedMilestones: [
      "Showroom / Godown Arrangement",
      "Interior & Storage Racking",
      "GST & Trade Licence Registration",
      "Supplier Onboarding",
      "Initial Inventory Procurement",
      "Staff Hiring",
      "Commencement of Trading Operations"
    ],
    defaultExpensePresets: [
      { key: "purchases", label: "Cost of Goods Traded / Purchases", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "freightInward", label: "Inward Freight & Handling", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Staff Salaries & Wages", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Shop / Warehouse Rent", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "electricity", label: "Electricity & Utilities", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "adminExp", label: "Administrative Expenses", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "sellingExp", label: "Selling, Packing & Distribution", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  SERVICES: {
    category: "SERVICES",
    label: "Service Businesses",
    shortLabel: "Services",
    summary: "Services offered, expected engagements or customers, average billing, service capacity and employee costs.",
    itemModuleTitle: "Service Lines & Billing Capacity",
    itemNameLabel: "Service Category",
    unitPlaceholder: "Clients / Engagements",
    capacityLabel: "Annual Service Capacity",
    utilisationLabel: "Expected Utilisation (%)",
    sellingPriceLabel: "Average Annual Billing (\u20B9)",
    directCostLabel: "Direct Delivery Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Service Capacity \xD7 Expected Utilisation (%) \xD7 Average Billing",
    customFields: [
      { key: "deliveryModel", label: "Service Delivery Model", placeholder: "On-site / Office-based / Retainer / Project-based" },
      { key: "softwareInfra", label: "Technology / Software Tools", placeholder: "List licences, hardware, or platforms used" },
      { key: "billingCycle", label: "Billing & Collection Cycle", placeholder: "Monthly retainer / Milestone / Upon completion" }
    ],
    standardIntroParagraph: "The enterprise operates in the service sector, delivering specialised services to individual or institutional clients. [Describe core service offerings and client segments here.]",
    standardTechnicalParagraph: "Revenue capacity is governed by skilled personnel availability, billable engagement capacity, and average realisation per client as specified by the user.",
    standardMarketParagraph: "[Document target customer profile, repeat client expectations, geographic reach, and market competition based on management inputs.]",
    suggestedMilestones: [
      "Office Premises Arrangement",
      "Fit-out & IT Infrastructure",
      "Registrations & Professional Approvals",
      "Team Recruitment & Onboarding",
      "Client Outreach & Onboarding",
      "Commercial Operations"
    ],
    defaultExpensePresets: [
      { key: "directServiceCost", label: "Direct Sub-contractor / Service Cost", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Employee Salaries & Remuneration", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Office Rent", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "utilities", label: "Electricity, Internet & Telecom", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "adminExp", label: "Administrative & Professional Fees", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "sellingExp", label: "Business Development & Marketing", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  AGRICULTURE: {
    category: "AGRICULTURE",
    label: "Agriculture & Allied Activities",
    shortLabel: "Agriculture",
    summary: "Crop or allied activity, land ownership/lease, cultivation area, yield assumptions, selling price and seasonal costs.",
    itemModuleTitle: "Crops / Allied Activity Yield & Realisation",
    itemNameLabel: "Crop / Produce",
    unitPlaceholder: "Quintals / Litres / Kg",
    capacityLabel: "Expected Total Annual Yield",
    utilisationLabel: "Realisable Output (%)",
    sellingPriceLabel: "Expected Selling Price / Unit (\u20B9)",
    directCostLabel: "Input Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Expected Annual Yield \xD7 Realisable Output (%) \xD7 Expected Selling Price per Unit",
    customFields: [
      { key: "landArea", label: "Cultivation / Farm Area", placeholder: "Acres / Hectares and survey number" },
      { key: "irrigationSource", label: "Irrigation & Water Source", placeholder: "Borewell / Canal / Drip irrigation" },
      { key: "cropCycles", label: "Crop Seasons / Cycles per Year", placeholder: "Kharif / Rabi / Perennial" },
      { key: "storageNote", label: "Storage / Cold Chain Access", placeholder: "Own storage / Mandi / Processing tie-up" }
    ],
    standardIntroParagraph: "The venture undertakes agricultural or allied activities involving cultivation, dairy, poultry, horticulture, or related primary production. [Describe specific activity and land location.]",
    standardTechnicalParagraph: "Production estimates depend on land area, seasonal yields, irrigation reliability, and input costs provided by the applicant.",
    standardMarketParagraph: "[Specify mandi/APMC access, cooperative or institutional buyers, and prevailing selling channel details.]",
    suggestedMilestones: [
      "Land Preparation / Shed Construction",
      "Irrigation & Fencing Setup",
      "Equipment / Livestock Procurement",
      "Input Procurement (Seeds / Feed)",
      "First Production Cycle",
      "Harvest / Commercial Dispatch"
    ],
    defaultExpensePresets: [
      { key: "agriInputs", label: "Seeds, Fertiliser, Feed & Consumables", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "farmLabour", label: "Farm / Seasonal Labour", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "powerWater", label: "Electricity, Diesel & Irrigation", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "leaseRent", label: "Land Lease / Rent (if leased)", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "repairs", label: "Equipment Repairs & Maintenance", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "transportSell", label: "Transport & Mandi Expenses", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  CONSTRUCTION: {
    category: "CONSTRUCTION",
    label: "Construction & Contracting",
    shortLabel: "Construction",
    summary: "Contract nature, expected contract receipts, execution capacity, material/labour/subcontracting and receivable periods.",
    itemModuleTitle: "Contract Categories & Execution Capacity",
    itemNameLabel: "Contract Type",
    unitPlaceholder: "Projects / Sq. Ft.",
    capacityLabel: "Annual Execution Capacity",
    utilisationLabel: "Expected Utilisation (%)",
    sellingPriceLabel: "Average Billing / Unit (\u20B9)",
    directCostLabel: "Direct Material & Subcontract / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Execution Capacity \xD7 Expected Utilisation (%) \xD7 Average Billing Rate",
    customFields: [
      { key: "contractNature", label: "Nature of Contracts", placeholder: "Civil / Roads / Electrical / Industrial / Government" },
      { key: "workInHand", label: "Confirmed Work Orders in Hand", placeholder: "Enter total value if any (otherwise NIL)" },
      { key: "emPanelment", label: "Class / Registration Details", placeholder: "PWD / CPWD / Municipal / Private" },
      { key: "retentionTerms", label: "Retention Money & BG Terms", placeholder: "e.g., 5% retention, receivable period" }
    ],
    standardIntroParagraph: "The enterprise carries out construction and contracting works including execution of civil, infrastructure, electrical, or allied contracts. [Specify contract types and client categories.]",
    standardTechnicalParagraph: "Execution depends on machinery availability, labour deployment, subcontracting capacity, and timely certification of running account (RA) bills.",
    standardMarketParagraph: "[Enter details of bidding pipeline, client mix (government/private), and execution history as supplied by management.]",
    suggestedMilestones: [
      "Registrations & Contractor Empanelment",
      "Machinery & Shuttering Procurement",
      "Site Office & Yard Setup",
      "Core Technical Team Hiring",
      "Work Order Mobilisation",
      "Commercial Billing Commencement"
    ],
    defaultExpensePresets: [
      { key: "materials", label: "Construction Materials (Cement, Steel, etc.)", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "subcontracting", label: "Subcontracting Charges", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "siteLabour", label: "Site Wages & Technical Staff", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "equipmentFuel", label: "Diesel, Hire Charges & Site Overheads", group: "OPERATING", method: "PERCENT_OF_REVENUE" },
      { key: "repairs", label: "Machinery Repairs & Maintenance", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "adminExp", label: "Office & Administrative Expenses", group: "OPERATING", method: "GROWTH_RATE" }
    ]
  },
  TRANSPORT: {
    category: "TRANSPORT",
    label: "Transport & Logistics",
    shortLabel: "Transport",
    summary: "Number and type of vehicles, acquisition cost, trips/operating capacity, average billing, fuel, driver and maintenance.",
    itemModuleTitle: "Fleet Capacity, Trips & Freight Billing",
    itemNameLabel: "Vehicle Type / Route",
    unitPlaceholder: "Trips / Vehicle-Months",
    capacityLabel: "Annual Trips / Capacity",
    utilisationLabel: "Fleet Utilisation (%)",
    sellingPriceLabel: "Average Billing per Trip (\u20B9)",
    directCostLabel: "Fuel & Trip Cost per Trip (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Trips (All Vehicles) \xD7 Fleet Utilisation (%) \xD7 Average Billing per Trip",
    customFields: [
      { key: "fleetCount", label: "Total Number & Type of Vehicles", placeholder: "e.g., 4 HCV Trucks / 2 LCV Vans" },
      { key: "permitDetails", label: "Permits & Fitness Certificates", placeholder: "National / State permit status" },
      { key: "primaryRoutes", label: "Primary Operating Routes", placeholder: "Describe key corridors or client routes" }
    ],
    standardIntroParagraph: "The enterprise operates in road transport and logistics, providing goods or passenger movement services using owned or leased commercial vehicles. [Specify fleet configuration and service type.]",
    standardTechnicalParagraph: "Operating revenue and profitability are driven by vehicle uptime, trip count per month, average freight realisation, fuel consumption, driver costs, tolls, and preventive maintenance.",
    standardMarketParagraph: "[Detail industrial clients, logistics aggregators, dedicated contract routes, or spot-market operations.]",
    suggestedMilestones: [
      "Chassis / Vehicle Booking",
      "Body Building (if applicable)",
      "Registration, Permits & Insurance",
      "Driver & Crew Recruitment",
      "GPS / Fleet Tracking Setup",
      "Commencement of Commercial Trips"
    ],
    defaultExpensePresets: [
      { key: "fuel", label: "Diesel / Fuel Expenses", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "tolls", label: "Toll, Permit & Route Expenses", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "driverSalaries", label: "Driver & Cleaner Salaries / Bhatta", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "tyresMaint", label: "Tyres, Repairs & Maintenance", group: "OPERATING", method: "PERCENT_OF_REVENUE" },
      { key: "vehicleIns", label: "Vehicle Insurance & Road Tax", group: "OPERATING", method: "FIXED_AMOUNT" },
      { key: "adminExp", label: "Office Rent & Admin Expenses", group: "OPERATING", method: "GROWTH_RATE" }
    ]
  },
  HOSPITALITY: {
    category: "HOSPITALITY",
    label: "Hospitality & Restaurants",
    shortLabel: "Hospitality",
    summary: "Rooms, seats or operating capacity, occupancy/utilisation, average selling price, F&B revenue and operating costs.",
    itemModuleTitle: "Rooms / Seating Capacity & Occupancy",
    itemNameLabel: "Revenue Stream (Rooms / F&B / Events)",
    unitPlaceholder: "Room-Nights / Covers",
    capacityLabel: "Annual Available Capacity",
    utilisationLabel: "Expected Occupancy / Util. (%)",
    sellingPriceLabel: "Average Rate / Ticket Size (\u20B9)",
    directCostLabel: "F&B / Direct Consumable Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Available Capacity \xD7 Occupancy / Utilisation (%) \xD7 Average Rate",
    customFields: [
      { key: "roomSeatCount", label: "Total Rooms / Dining Seats", placeholder: "e.g., 20 Rooms / 60-seater restaurant" },
      { key: "operatingDays", label: "Operating Days per Year", placeholder: "e.g., 365 days" },
      { key: "fssaiLicences", label: "FSSAI / Fire / Municipal Licences", placeholder: "Status of mandatory approvals" }
    ],
    standardIntroParagraph: "The business operates in the hospitality and food service industry. [Describe accommodation, dining format, banqueting, or catering facilities proposed.]",
    standardTechnicalParagraph: "Revenue estimates reflect available room-nights or dining covers multiplied by expected occupancy/utilisation and average realisation entered by the user.",
    standardMarketParagraph: "[Describe local footfall, business/leisure travel demand, catchment area, and nearby competing establishments.]",
    suggestedMilestones: [
      "Property Arrangement / Lease",
      "Civil Renovation & Interiors",
      "Kitchen & Room Equipment",
      "FSSAI, Fire & Local Licences",
      "Staff Hiring & Training",
      "Soft Launch & Trial Run",
      "Commercial Opening"
    ],
    defaultExpensePresets: [
      { key: "fbCost", label: "Food, Beverage & Kitchen Provisions", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "housekeeping", label: "Housekeeping & Linen Consumables", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Hospitality Staff & Kitchen Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Property Rent / Lease", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "utilities", label: "Electricity, Gas & Water", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "repairs", label: "Repairs & Facility Maintenance", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "marketing", label: "OTA Commissions & Marketing", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  HEALTHCARE: {
    category: "HEALTHCARE",
    label: "Healthcare & Medical Services",
    shortLabel: "Healthcare",
    summary: "Beds, consultation slots or diagnostic capacity, utilisation, average billing, consumables and specialist staffing.",
    itemModuleTitle: "Clinical / Diagnostic Capacity & Realisation",
    itemNameLabel: "Department / Service Line",
    unitPlaceholder: "Patients / Tests / Bed-Days",
    capacityLabel: "Annual Capacity",
    utilisationLabel: "Expected Utilisation (%)",
    sellingPriceLabel: "Average Billing / Unit (\u20B9)",
    directCostLabel: "Consumables / Reagents / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Capacity \xD7 Expected Utilisation (%) \xD7 Average Billing per Unit",
    customFields: [
      { key: "bedsOrChairs", label: "Number of Beds / Units / Equipment", placeholder: "e.g., 15 beds / 2 diagnostic machines" },
      { key: "clinicalRegistrations", label: "Clinical Establishment / Bio-Medical Waste", placeholder: "Status of regulatory approvals" },
      { key: "insurancePanels", label: "TPA / Empanelment Status", placeholder: "If applicable" }
    ],
    standardIntroParagraph: "The entity proposes to operate healthcare / medical / diagnostic services. [Specify speciality, clinical scope, and facility type.]",
    standardTechnicalParagraph: "Capacity planning incorporates patient throughput, diagnostic equipment uptime, specialist availability, and medical consumables as defined by the applicant.",
    standardMarketParagraph: "[Outline catchment population, referral network, and existing healthcare infrastructure in the project area.]",
    suggestedMilestones: [
      "Premises Selection & Layout",
      "Interior & Clean-area Readiness",
      "Medical Equipment Procurement",
      "Installation & Calibration",
      "Clinical & BMW Approvals",
      "Doctor & Nursing Recruitment",
      "Commencement of Services"
    ],
    defaultExpensePresets: [
      { key: "consumables", label: "Medical Consumables / Pharmacy / Reagents", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "doctorFees", label: "Visiting Doctor / Consultant Fees", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Nursing, Technical & Admin Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Clinic / Hospital Rent", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "power", label: "Electricity & Backup Power", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "amc", label: "Equipment AMC & Maintenance", group: "OPERATING", method: "FIXED_AMOUNT" },
      { key: "adminExp", label: "Administrative & BMW Compliance", group: "OPERATING", method: "GROWTH_RATE" }
    ]
  },
  EDUCATION: {
    category: "EDUCATION",
    label: "Education & Training",
    shortLabel: "Education",
    summary: "Student/batch intake capacity, enrolment ratio, average annual fee, faculty costs and facility expenses.",
    itemModuleTitle: "Programmes / Batches & Fee Realisation",
    itemNameLabel: "Course / Programme",
    unitPlaceholder: "Students / Trainees",
    capacityLabel: "Annual Intake Capacity",
    utilisationLabel: "Enrolment / Occupancy (%)",
    sellingPriceLabel: "Average Annual Fee (\u20B9)",
    directCostLabel: "Study Material / Assessment / Student (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Intake Capacity \xD7 Enrolment (%) \xD7 Average Annual Fee",
    customFields: [
      { key: "classrooms", label: "Classrooms / Labs / Seating Capacity", placeholder: "e.g., 6 classrooms, 180 seats per shift" },
      { key: "affiliations", label: "Affiliations / Accreditations", placeholder: "Board / University / Skill Council (if any)" }
    ],
    standardIntroParagraph: "The institution operates in the education, coaching, or vocational training sector. [Describe target student group, curriculum, and delivery mode.]",
    standardTechnicalParagraph: "Operating projections are driven by sanctioned/available seating capacity, expected enrolment percentage, average fee structure, and faculty staffing.",
    standardMarketParagraph: "[Detail target demographic, academic demand in the locality, and competing institutions.]",
    suggestedMilestones: [
      "Campus / Centre Premises Lease",
      "Classroom & Lab Fit-out",
      "Furniture, AV & IT Setup",
      "Approvals & Registrations",
      "Faculty Recruitment",
      "Admissions Cycle",
      "Batch Commencement"
    ],
    defaultExpensePresets: [
      { key: "materials", label: "Study Material, Books & Exam Costs", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "facultySalaries", label: "Faculty & Trainer Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "adminSalaries", label: "Non-Teaching Staff Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Campus / Centre Rent", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "utilities", label: "Electricity, Internet & Maintenance", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "marketing", label: "Admissions Outreach & Advertising", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  REAL_ESTATE: {
    category: "REAL_ESTATE",
    label: "Real Estate & Property-Related",
    shortLabel: "Real Estate",
    summary: "Saleable or leasable area, occupancy/sales schedule, realisation per sq. ft., construction/maintenance costs.",
    itemModuleTitle: "Saleable / Leasable Area & Realisation",
    itemNameLabel: "Unit / Property Segment",
    unitPlaceholder: "Sq. Ft. / Units",
    capacityLabel: "Annual Saleable / Leasable Area",
    utilisationLabel: "Sales / Occupancy (%)",
    sellingPriceLabel: "Rate per Unit / Sq. Ft. (\u20B9)",
    directCostLabel: "Development / Maintenance Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Area / Units \xD7 Sales or Occupancy (%) \xD7 Average Rate",
    customFields: [
      { key: "propertyType", label: "Property Nature", placeholder: "Commercial Lease / Residential Development / Warehousing" },
      { key: "reraNote", label: "RERA / Municipal Approval Status", placeholder: "Applicable registration numbers or status" },
      { key: "totalArea", label: "Total Land & Built-up Area", placeholder: "Enter plot size and proposed FSI" }
    ],
    standardIntroParagraph: "The enterprise is engaged in property development, leasing, warehousing, or allied real estate operations. [Specify project nature and location.]",
    standardTechnicalParagraph: "Projections reflect area-based revenue schedules, phasing of sales/occupancy, and direct development or property upkeep costs entered by management.",
    standardMarketParagraph: "[Describe micro-market characteristics, connectivity, tenant/buyer profile, and comparable pricing notes.]",
    suggestedMilestones: [
      "Land Acquisition / Title Due Diligence",
      "Architectural Plans & Municipal Sanctions",
      "RERA Registration (if applicable)",
      "Substructure & Civil Construction",
      "MEP & Finishing Works",
      "Occupancy / Completion Certificate",
      "Handover / Leasing Commencement"
    ],
    defaultExpensePresets: [
      { key: "construction", label: "Development / Construction / Upkeep Cost", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Project & Facility Staff Salaries", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "propertyTax", label: "Property Tax & Insurance", group: "OPERATING", method: "FIXED_AMOUNT" },
      { key: "adminExp", label: "Legal, Professional & Admin Expenses", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "brokerage", label: "Brokerage & Marketing Expenses", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  },
  OTHER: {
    category: "OTHER",
    label: "Other Businesses",
    shortLabel: "Other",
    summary: "Configurable business description with manual or formula-driven revenue and expense assumptions.",
    itemModuleTitle: "Configurable Revenue Streams",
    itemNameLabel: "Revenue Item / Activity",
    unitPlaceholder: "Units / Contracts",
    capacityLabel: "Annual Capacity / Volume",
    utilisationLabel: "Expected Utilisation (%)",
    sellingPriceLabel: "Average Rate / Unit (\u20B9)",
    directCostLabel: "Direct Cost / Unit (\u20B9)",
    revenueFormulaDescription: "Revenue = Annual Volume \xD7 Expected Utilisation (%) \xD7 Average Rate per Unit",
    customFields: [
      { key: "activityDescription", label: "Specific Business Model Description", placeholder: "Describe operations clearly" },
      { key: "keyLicenses", label: "Key Licences / Registrations Required", placeholder: "Enter applicable licences" }
    ],
    standardIntroParagraph: "The enterprise proposes to operate in the business activity described by management. [Enter complete activity details, operating model, and background.]",
    standardTechnicalParagraph: "All revenue, direct cost, and operating expense figures are computed directly from the custom assumptions entered in the Financial Assumptions section.",
    standardMarketParagraph: "[Enter target customer profile, geographical reach, and competition notes based on applicant knowledge.]",
    suggestedMilestones: [
      "Premises / Site Arrangement",
      "Equipment & Infrastructure Setup",
      "Registrations & Statutory Approvals",
      "Staffing",
      "Trial Run",
      "Commercial Operations"
    ],
    defaultExpensePresets: [
      { key: "directCost", label: "Direct Costs / Cost of Sales", group: "DIRECT", method: "PERCENT_OF_REVENUE" },
      { key: "staffSalaries", label: "Salaries & Employee Expenses", group: "EMPLOYEE", method: "GROWTH_RATE" },
      { key: "rent", label: "Rent & Premises Cost", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "utilities", label: "Utilities & Power", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "adminExp", label: "Administrative Expenses", group: "OPERATING", method: "GROWTH_RATE" },
      { key: "sellingExp", label: "Selling & Distribution Expenses", group: "OPERATING", method: "PERCENT_OF_REVENUE" }
    ]
  }
};
var ALL_BUSINESS_CATEGORIES = Object.values(SECTOR_TEMPLATES);
function isExistingBusinessProposal(natures) {
  if (natures.includes("NEW_BUSINESS") && natures.length === 1) return false;
  return natures.some(
    (n) => ["EXPANSION", "MODERNISATION_DIVERSIFICATION", "WORKING_CAPITAL", "TERM_LOAN", "TERM_LOAN_AND_WC"].includes(n)
  ) && !natures.includes("NEW_BUSINESS");
}
function createDefaultNarrativeChapters(category, isExisting) {
  const tpl = SECTOR_TEMPLATES[category];
  const chapters = [
    {
      key: "executive_summary",
      title: "Executive Summary",
      content: "This Project Report presents the business background, promoter profile, proposed project scope, capital outlay, means of finance, and rule-based financial projections prepared from information and assumptions supplied by the applicant. All projected figures are estimates and are not audited or bank-approved.",
      isOptional: false,
      included: true
    },
    {
      key: "introduction",
      title: "Introduction to the Business",
      content: tpl.standardIntroParagraph,
      isOptional: false,
      included: true
    },
    {
      key: "promoter_background",
      title: "Promoter Background",
      content: "Details of promoters, partners, or directors\u2014including qualifications, relevant experience, capital contribution, and ownership percentage\u2014are summarised from the Promoter Information schedule.",
      isOptional: false,
      included: true
    },
    {
      key: "existing_business_history",
      title: "Existing Business History",
      content: isExisting ? "[Summarise past operational track record, existing products/services, established customer relationships, and rationale for seeking additional credit facilities.]" : "Not applicable \u2014 this report pertains to a proposed new venture.",
      isOptional: true,
      included: isExisting
    },
    {
      key: "proposed_project",
      title: "Nature of Proposed Project",
      content: "[State clearly the objective of the proposed project, capital assets to be acquired or constructed, working capital requirement, and expected date of commercial operations.]",
      isOptional: false,
      included: true
    },
    {
      key: "products_services",
      title: "Products and Services",
      content: "[Describe key products manufactured/traded or services offered, specifications, pricing basis, and revenue streams.]",
      isOptional: false,
      included: true
    },
    {
      key: "market_potential",
      title: "Market Potential",
      content: tpl.standardMarketParagraph,
      isOptional: true,
      included: true
    },
    {
      key: "marketing_strategy",
      title: "Marketing Strategy",
      content: "[Enter sales channels, customer acquisition methods, credit policy, and distribution strategy.]",
      isOptional: true,
      included: true
    },
    {
      key: "technical_operational",
      title: "Technical and Operational Details",
      content: tpl.standardTechnicalParagraph,
      isOptional: false,
      included: true
    },
    {
      key: "infrastructure_location",
      title: "Infrastructure and Location",
      content: "[Provide details of land/premises ownership or lease status, connectivity, power, water, and utility arrangements.]",
      isOptional: true,
      included: true
    },
    {
      key: "machinery_equipment",
      title: "Machinery and Equipment",
      content: "Fixed assets proposed for acquisition, along with depreciation method and useful life/rate assumptions, are detailed in the Project Cost and Depreciation Schedule sections.",
      isOptional: true,
      included: true
    },
    {
      key: "manpower",
      title: "Manpower Requirements",
      content: "[Specify total staff strength including skilled, semi-skilled, supervisory, and administrative personnel.]",
      isOptional: true,
      included: true
    },
    {
      key: "implementation_schedule",
      title: "Project Implementation Schedule",
      content: "The indicative milestone schedule from premises readiness to commercial commencement is summarised below from the applicant inputs.",
      isOptional: true,
      included: true
    },
    {
      key: "project_cost",
      title: "Project Cost",
      content: "The total project outlay is compiled across land & building, plant & machinery, other fixed assets, pre-operative expenses, and initial working capital requirements.",
      isOptional: false,
      included: true
    },
    {
      key: "means_of_finance",
      title: "Means of Finance",
      content: "Funding sources comprise promoter/partner contribution, proposed bank term loan, working capital limit, unsecured loans, and eligible subsidies (with anticipated subsidies clearly separated from assured funds).",
      isOptional: false,
      included: true
    },
    {
      key: "financial_performance",
      title: "Historical Financial Performance",
      content: isExisting ? "Actual and provisional historical financial statements are presented separately from projected statements for comparative appraisal." : "Historical statements are not applicable for a newly proposed enterprise.",
      isOptional: true,
      included: isExisting
    },
    {
      key: "financial_projections",
      title: "Financial Projections",
      content: "Projected Profit & Loss Accounts and Balance Sheets are deterministically calculated from user-specified revenue, expense, depreciation, loan, working capital, and tax assumptions. Indian financial years (1 April to 31 March) are used throughout.",
      isOptional: false,
      included: true
    },
    {
      key: "loan_repayment",
      title: "Loan Repayment Schedule",
      content: "Term loan repayment schedules reflect opening balances, moratorium periods, interest rates, principal repayments, and closing balances strictly from disbursement onward.",
      isOptional: false,
      included: true
    },
    {
      key: "dscr_analysis",
      title: "DSCR Analysis",
      content: "Debt Service Coverage Ratio (DSCR) is computed using the convention: (PAT + Depreciation + Interest on Term Loans) \xF7 (Principal Repayment + Interest on Term Loans). Average DSCR excludes years with zero debt servicing. DSCR figures are presented strictly for analytical review and are not represented as bank-approved.",
      isOptional: false,
      included: true
    },
    {
      key: "conclusion",
      title: "Conclusion",
      content: "The foregoing financial schedules and assumptions are submitted for appraisal by the lending institution. Actual operating outcomes will depend on execution, market conditions, and operational performance relative to the assumptions entered by the applicant.",
      isOptional: false,
      included: true
    }
  ];
  return chapters.map((ch, idx) => ({
    id: `ch_${ch.key}`,
    sectionKey: ch.key,
    title: ch.title,
    content: ch.content,
    sortOrder: idx,
    included: ch.included,
    isOptional: ch.isOptional,
    customTable: null,
    imageFilename: null
  }));
}
function createBlankProjectReport(params) {
  const tpl = SECTOR_TEMPLATES[params.category];
  const isExisting = isExistingBusinessProposal(params.proposalNatures);
  const n = Math.max(1, Math.min(10, params.projectionYears || 5));
  return {
    id: params.id,
    businessId: params.businessId,
    title: params.title,
    businessCategory: params.category,
    proposalNatures: params.proposalNatures,
    constitution: params.constitution,
    projectLocation: params.projectLocation,
    firstProjectionYear: params.firstProjectionYear,
    projectionYears: n,
    status: "DRAFT",
    business: {
      id: params.businessId,
      name: params.businessName,
      tradeName: "",
      constitution: params.constitution,
      category: params.category,
      registeredAddress: params.projectLocation,
      premisesAddress: params.projectLocation,
      district: "",
      state: "",
      pinCode: "",
      phone: "",
      email: "",
      pan: "",
      gstin: "",
      udyamNumber: "",
      establishmentDate: "",
      natureOfActivity: tpl.label,
      nicCode: "",
      website: "",
      locations: [],
      promoters: []
    },
    background: {
      historyNarrative: isExisting ? "" : tpl.standardIntroParagraph,
      existingProductsServices: "",
      existingCustomerBase: "",
      existingInfrastructure: "",
      existingTurnoverSummary: "",
      reasonForFinance: "",
      businessOpportunity: "",
      projectObjectives: "",
      proposedCommencementDate: "",
      commercialOperationsDate: "",
      originalCommencementDate: "",
      yearsOfOperation: 0
    },
    technical: {
      descriptionOfActivity: "",
      productsOrServicesSummary: "",
      targetCustomers: "",
      targetGeographicalMarket: "",
      marketingStrategy: "",
      salesChannels: "",
      existingCompetition: "",
      competitiveAdvantages: "",
      expectedDemand: "",
      rawMaterialAvailability: "",
      labourAvailability: "",
      utilitiesRequired: "",
      infrastructureSummary: "",
      operationalRequirements: "",
      customFields: tpl.customFields.map((f) => ({ key: f.key, label: f.label, value: "" })),
      items: [],
      landDetails: "",
      buildingDetails: "",
      premisesStatus: "PROPOSED",
      totalEmployees: 0,
      skilledEmployees: 0,
      unskilledEmployees: 0,
      productionCycleDays: 0,
      inventoryHoldingDays: 0,
      supplierCreditDays: 0,
      customerCreditDays: 0,
      landAreaNote: "",
      leaseOrOwnershipNote: "",
      implementationMilestones: tpl.suggestedMilestones.map((m, i) => ({
        id: `ms_${i + 1}`,
        milestone: m,
        targetDate: "",
        status: "PENDING",
        remarks: ""
      }))
    },
    projectCosts: [],
    financeSources: [],
    historicalFinancials: [],
    assumptions: {
      revenueMethod: "GROWTH_RATE",
      baseYearRevenue: 0,
      revenueBaseSource: "MANUAL",
      revenueGrowthByYear: Array(n).fill(0),
      revenueOverrides: Array(n).fill(null),
      otherIncomeByYear: Array(n).fill(0),
      expenses: tpl.defaultExpensePresets.map((p) => ({
        id: `exp_${p.key}`,
        key: p.key,
        label: p.label,
        group: p.group,
        method: p.method,
        baseValue: 0,
        growthRatePct: 0,
        byYear: Array(n).fill(0),
        isManualOverrideByYear: Array(n).fill(false)
      })),
      taxRatePctByYear: Array(n).fill(0),
      taxOverrides: Array(n).fill(null),
      carryForwardLoss: false,
      drawingsOrDividendsByYear: Array(n).fill(0),
      additionalCapitalByYear: Array(n).fill(0),
      workingCapital: {
        inventoryDays: 0,
        debtorDays: 0,
        creditorDays: 0,
        workingCapitalLoanLimit: 0,
        workingCapitalInterestPct: 0,
        workingCapitalUtilisationPctByYear: Array(n).fill(100),
        otherCurrentLiabilitiesByYear: Array(n).fill(0),
        otherCurrentAssetsByYear: Array(n).fill(0),
        loansAndAdvancesByYear: Array(n).fill(0),
        investmentsByYear: Array(n).fill(0),
        otherLiabilitiesByYear: Array(n).fill(0),
        preliminaryExpenseAmortYears: 5
      },
      useOpeningFromHistorical: isExisting,
      openingOverrides: {
        cashAndBank: null,
        capital: null,
        reservesAndSurplus: null
      },
      manualBalanceSheetOverrides: {},
      manualAdjustmentByYear: Array(n).fill(0),
      manualAdjustmentNotesByYear: Array(n).fill(""),
      loans: [],
      assets: []
    },
    narratives: createDefaultNarrativeChapters(params.category, isExisting),
    documents: []
  };
}

// lib/db/sqlite.ts
var DATA_DIR = path.resolve(process.cwd(), "data");
var UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
var DB_PATH = path.resolve(DATA_DIR, "arthareport.sqlite");
var DEFAULT_SETTINGS = {
  consultantName: "",
  firmName: "",
  address: "",
  phone: "",
  email: "",
  registrationDetails: "",
  logoFilename: null,
  defaultProjectionYears: 5,
  defaultCurrencyScale: "LAKHS",
  defaultDepreciationMethod: "WDV",
  defaultReportFormat: "PDF",
  defaultFirstFinancialYear: 2026,
  coverSubtitle: "Bank Loan Project Report",
  footerText: "Prepared strictly from applicant-supplied information and assumptions.",
  disclaimerText: "This Project Report has been compiled solely on the basis of information, data, and financial assumptions provided by the applicant. Actual and provisional figures are clearly distinguished from projected estimates. Projections are not audited, certified, bank-approved, or guaranteed to receive financing."
};
var dbInstance = null;
function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
function getDb() {
  if (dbInstance) return dbInstance;
  ensureDirs();
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      constitution TEXT NOT NULL,
      category TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_reports (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL,
      first_projection_year INTEGER NOT NULL,
      projection_years INTEGER NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS supporting_documents (
      id TEXT PRIMARY KEY,
      project_report_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      doc_category TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_report_id) REFERENCES project_reports(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      project_report_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      field_name TEXT NOT NULL,
      old_value TEXT NOT NULL,
      new_value TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_report_id) REFERENCES project_reports(id) ON DELETE CASCADE
    );
  `);
  const existingProfile = db.prepare("SELECT id FROM user_profile WHERE id = 1").get();
  if (!existingProfile) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare("INSERT INTO user_profile (id, data, updated_at) VALUES (1, ?, ?)").run(
      JSON.stringify(DEFAULT_SETTINGS),
      now
    );
  }
  dbInstance = db;
  return db;
}
function safeUploadPath(filename) {
  const base = path.basename(filename);
  if (!base || base !== filename || base.includes("..") || base.includes("/") || base.includes("\\")) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, base);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}
function getSettings() {
  const db = getDb();
  const row = db.prepare("SELECT data FROM user_profile WHERE id = 1").get();
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.data) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
function saveSettings(settings) {
  const db = getDb();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(
    "INSERT INTO user_profile (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  ).run(JSON.stringify(settings), now);
  return settings;
}
function listBusinesses() {
  const db = getDb();
  const rows = db.prepare("SELECT data, created_at, updated_at FROM businesses ORDER BY updated_at DESC").all();
  return rows.map((r) => ({ ...JSON.parse(r.data), createdAt: r.created_at, updatedAt: r.updated_at }));
}
function getBusiness(id) {
  const db = getDb();
  const row = db.prepare("SELECT data, created_at, updated_at FROM businesses WHERE id = ?").get(id);
  if (!row) return null;
  return { ...JSON.parse(row.data), createdAt: row.created_at, updatedAt: row.updated_at };
}
function createBusiness(input) {
  const db = getDb();
  const id = `biz_${crypto.randomUUID()}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const biz = { ...input, id, createdAt: now, updatedAt: now };
  db.prepare(
    "INSERT INTO businesses (id, name, constitution, category, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(id, biz.name, biz.constitution, biz.category, JSON.stringify(biz), now, now);
  return biz;
}
function updateBusiness(id, patch) {
  const existing = getBusiness(id);
  if (!existing) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const updated = { ...existing, ...patch, id, updatedAt: now };
  const db = getDb();
  db.prepare(
    "UPDATE businesses SET name = ?, constitution = ?, category = ?, data = ?, updated_at = ? WHERE id = ?"
  ).run(updated.name, updated.constitution, updated.category, JSON.stringify(updated), now, id);
  return updated;
}
function deleteBusiness(id) {
  const db = getDb();
  const info = db.prepare("DELETE FROM businesses WHERE id = ?").run(id);
  return info.changes > 0;
}
function listProjects() {
  const db = getDb();
  const rows = db.prepare("SELECT id, business_id, title, category, status, first_projection_year, projection_years, data, created_at, updated_at FROM project_reports ORDER BY updated_at DESC").all();
  return rows.map((r) => {
    const parsed = JSON.parse(r.data);
    return {
      id: r.id,
      businessId: r.business_id,
      businessName: parsed.business?.name || "",
      title: r.title,
      category: r.category,
      constitution: parsed.constitution,
      status: r.status,
      firstProjectionYear: r.first_projection_year,
      projectionYears: r.projection_years,
      projectLocation: parsed.projectLocation || "",
      createdAt: r.created_at,
      updatedAt: r.updated_at
    };
  });
}
function getProject(id) {
  const db = getDb();
  const row = db.prepare("SELECT data, created_at, updated_at FROM project_reports WHERE id = ?").get(id);
  if (!row) return null;
  const project = JSON.parse(row.data);
  const docs = db.prepare("SELECT id, file_name, stored_name, file_type, doc_category, file_size, created_at FROM supporting_documents WHERE project_report_id = ? ORDER BY created_at DESC").all(id);
  project.documents = docs.map((d) => ({
    id: d.id,
    fileName: d.file_name,
    storedName: d.stored_name,
    fileType: d.file_type,
    docCategory: d.doc_category,
    fileSize: d.file_size,
    createdAt: d.created_at
  }));
  project.createdAt = row.created_at;
  project.updatedAt = row.updated_at;
  return project;
}
function createProject(params) {
  const db = getDb();
  const settings = getSettings();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.exec("BEGIN");
  try {
    let business = params.businessId ? getBusiness(params.businessId) : null;
    if (!business) {
      const newBizId = `biz_${crypto.randomUUID()}`;
      business = {
        id: newBizId,
        name: params.businessName,
        tradeName: "",
        constitution: params.constitution,
        category: params.category,
        registeredAddress: params.projectLocation,
        premisesAddress: params.projectLocation,
        district: "",
        state: "",
        pinCode: "",
        phone: "",
        email: "",
        pan: "",
        gstin: "",
        udyamNumber: "",
        establishmentDate: "",
        natureOfActivity: "",
        nicCode: "",
        website: "",
        locations: [],
        promoters: [],
        createdAt: now,
        updatedAt: now
      };
      db.prepare(
        "INSERT INTO businesses (id, name, constitution, category, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(business.id, business.name, business.constitution, business.category, JSON.stringify(business), now, now);
    }
    const projectId = `prj_${crypto.randomUUID()}`;
    const project = createBlankProjectReport({
      id: projectId,
      businessId: business.id,
      title: params.title,
      businessName: business.name,
      category: params.category,
      constitution: params.constitution,
      proposalNatures: params.proposalNatures,
      projectLocation: params.projectLocation,
      firstProjectionYear: params.firstProjectionYear,
      projectionYears: params.projectionYears,
      defaultDepreciationMethod: settings.defaultDepreciationMethod
    });
    project.business = { ...business, constitution: params.constitution, category: params.category };
    project.createdAt = now;
    project.updatedAt = now;
    db.prepare(
      "INSERT INTO project_reports (id, business_id, title, category, status, first_projection_year, projection_years, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      project.id,
      business.id,
      project.title,
      project.businessCategory,
      project.status,
      project.firstProjectionYear,
      project.projectionYears,
      JSON.stringify(project),
      now,
      now
    );
    db.exec("COMMIT");
    return project;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
function saveProject(id, nextData) {
  const db = getDb();
  const existing = getProject(id);
  if (!existing) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const updated = {
    ...nextData,
    id,
    businessId: existing.businessId,
    business: { ...nextData.business, id: existing.businessId },
    updatedAt: now,
    createdAt: existing.createdAt
  };
  db.exec("BEGIN");
  try {
    db.prepare(
      "UPDATE project_reports SET title = ?, category = ?, status = ?, first_projection_year = ?, projection_years = ?, data = ?, updated_at = ? WHERE id = ?"
    ).run(
      updated.title,
      updated.businessCategory,
      updated.status,
      updated.firstProjectionYear,
      updated.projectionYears,
      JSON.stringify(updated),
      now,
      id
    );
    db.prepare(
      "UPDATE businesses SET name = ?, constitution = ?, category = ?, data = ?, updated_at = ? WHERE id = ?"
    ).run(
      updated.business.name,
      updated.business.constitution,
      updated.business.category,
      JSON.stringify({ ...updated.business, updatedAt: now }),
      now,
      existing.businessId
    );
    const oldOverrides = JSON.stringify(existing.assumptions?.manualBalanceSheetOverrides || {});
    const newOverrides = JSON.stringify(updated.assumptions?.manualBalanceSheetOverrides || {});
    if (oldOverrides !== newOverrides) {
      db.prepare(
        "INSERT INTO audit_logs (id, project_report_id, entity_type, entity_id, field_name, old_value, new_value, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(`aud_${crypto.randomUUID()}`, id, "BALANCE_SHEET", id, "manualBalanceSheetOverrides", oldOverrides, newOverrides, "User updated Balance Sheet override", now);
    }
    const oldAdj = JSON.stringify(existing.assumptions?.manualAdjustmentByYear || []);
    const newAdj = JSON.stringify(updated.assumptions?.manualAdjustmentByYear || []);
    if (oldAdj !== newAdj) {
      db.prepare(
        "INSERT INTO audit_logs (id, project_report_id, entity_type, entity_id, field_name, old_value, new_value, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(`aud_${crypto.randomUUID()}`, id, "BALANCE_SHEET", id, "manualAdjustmentByYear", oldAdj, newAdj, (updated.assumptions?.manualAdjustmentNotesByYear || []).filter(Boolean).join("; "), now);
    }
    const oldRevOv = JSON.stringify(existing.assumptions?.revenueOverrides || []);
    const newRevOv = JSON.stringify(updated.assumptions?.revenueOverrides || []);
    if (oldRevOv !== newRevOv) {
      db.prepare(
        "INSERT INTO audit_logs (id, project_report_id, entity_type, entity_id, field_name, old_value, new_value, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(`aud_${crypto.randomUUID()}`, id, "ASSUMPTIONS", id, "revenueOverrides", oldRevOv, newRevOv, "User updated revenue override", now);
    }
    db.exec("COMMIT");
    return updated;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
function deleteProject(id) {
  const db = getDb();
  const docs = db.prepare("SELECT stored_name FROM supporting_documents WHERE project_report_id = ?").all(id);
  const info = db.prepare("DELETE FROM project_reports WHERE id = ?").run(id);
  if (info.changes > 0) {
    for (const d of docs) {
      const p = safeUploadPath(d.stored_name);
      if (p && fs.existsSync(p)) {
        try {
          fs.unlinkSync(p);
        } catch {
        }
      }
    }
    return true;
  }
  return false;
}
function duplicateProject(id) {
  const src = getProject(id);
  if (!src) return null;
  const db = getDb();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const newId = `prj_${crypto.randomUUID()}`;
  const copy = {
    ...src,
    id: newId,
    title: `${src.title} (Copy)`,
    status: "DRAFT",
    documents: [],
    createdAt: now,
    updatedAt: now
  };
  db.prepare(
    "INSERT INTO project_reports (id, business_id, title, category, status, first_projection_year, projection_years, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    copy.id,
    copy.businessId,
    copy.title,
    copy.businessCategory,
    copy.status,
    copy.firstProjectionYear,
    copy.projectionYears,
    JSON.stringify(copy),
    now,
    now
  );
  return copy;
}
function addSupportingDocument(params) {
  const db = getDb();
  const id = `doc_${crypto.randomUUID()}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  db.prepare(
    "INSERT INTO supporting_documents (id, project_report_id, file_name, stored_name, file_type, doc_category, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(id, params.projectReportId, params.fileName, params.storedName, params.fileType, params.docCategory, params.fileSize, now);
  return {
    id,
    fileName: params.fileName,
    storedName: params.storedName,
    fileType: params.fileType,
    docCategory: params.docCategory,
    fileSize: params.fileSize,
    createdAt: now
  };
}
function deleteSupportingDocument(projectReportId, docId) {
  const db = getDb();
  const row = db.prepare("SELECT stored_name FROM supporting_documents WHERE id = ? AND project_report_id = ?").get(docId, projectReportId);
  if (!row) return false;
  db.prepare("DELETE FROM supporting_documents WHERE id = ? AND project_report_id = ?").run(docId, projectReportId);
  const p = safeUploadPath(row.stored_name);
  if (p && fs.existsSync(p)) {
    try {
      fs.unlinkSync(p);
    } catch {
    }
  }
  return true;
}
function getAuditLogs(projectReportId) {
  const db = getDb();
  const rows = db.prepare("SELECT id, project_report_id, entity_type, entity_id, field_name, old_value, new_value, reason, updated_at FROM audit_logs WHERE project_report_id = ? ORDER BY updated_at DESC LIMIT 200").all(projectReportId);
  return rows.map((r) => ({
    id: r.id,
    projectReportId: r.project_report_id,
    entityType: r.entity_type,
    entityId: r.entity_id,
    fieldName: r.field_name,
    oldValue: r.old_value,
    newValue: r.new_value,
    reason: r.reason,
    updatedAt: r.updated_at
  }));
}
function getDashboardStats() {
  const db = getDb();
  const totalBusinesses = db.prepare("SELECT COUNT(*) as c FROM businesses").get().c;
  const totalProjects = db.prepare("SELECT COUNT(*) as c FROM project_reports").get().c;
  const draftReports = db.prepare("SELECT COUNT(*) as c FROM project_reports WHERE status = 'DRAFT'").get().c;
  const completedReports = db.prepare("SELECT COUNT(*) as c FROM project_reports WHERE status = 'COMPLETED'").get().c;
  const inReviewReports = db.prepare("SELECT COUNT(*) as c FROM project_reports WHERE status = 'IN_REVIEW'").get().c;
  const recentReports = listProjects().slice(0, 8);
  return {
    totalBusinesses,
    totalProjects,
    draftReports,
    inReviewReports,
    completedReports,
    recentReports
  };
}
function createBackupBundle() {
  const db = getDb();
  const settings = getSettings();
  const businesses = db.prepare("SELECT * FROM businesses").all();
  const projectReports = db.prepare("SELECT * FROM project_reports").all();
  const supportingDocuments = db.prepare("SELECT * FROM supporting_documents").all();
  const auditLogs = db.prepare("SELECT * FROM audit_logs").all();
  const files = {};
  if (fs.existsSync(UPLOADS_DIR)) {
    for (const entry of fs.readdirSync(UPLOADS_DIR)) {
      const p = safeUploadPath(entry);
      if (p && fs.existsSync(p) && fs.statSync(p).isFile()) {
        files[entry] = fs.readFileSync(p).toString("base64");
      }
    }
  }
  return {
    app: "ArthaReport",
    version: 1,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    settings,
    businesses,
    projectReports,
    supportingDocuments,
    auditLogs,
    files
  };
}
function restoreBackupBundle(bundle) {
  if (!bundle || bundle.app !== "ArthaReport" || bundle.version !== 1 || !Array.isArray(bundle.businesses) || !Array.isArray(bundle.projectReports)) {
    throw new Error("Invalid ArthaReport backup bundle format.");
  }
  ensureDirs();
  if (fs.existsSync(DB_PATH)) {
    const snap = path.resolve(DATA_DIR, `pre-restore-${Date.now()}.sqlite`);
    fs.copyFileSync(DB_PATH, snap);
  }
  const db = getDb();
  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM audit_logs; DELETE FROM supporting_documents; DELETE FROM project_reports; DELETE FROM businesses;");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    db.prepare("INSERT INTO user_profile (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at").run(
      JSON.stringify({ ...DEFAULT_SETTINGS, ...bundle.settings || {} }),
      now
    );
    const insBiz = db.prepare("INSERT INTO businesses (id, name, constitution, category, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const b of bundle.businesses) {
      insBiz.run(b.id, b.name, b.constitution, b.category, b.data, b.created_at, b.updated_at);
    }
    const insPrj = db.prepare("INSERT INTO project_reports (id, business_id, title, category, status, first_projection_year, projection_years, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const p of bundle.projectReports) {
      insPrj.run(p.id, p.business_id, p.title, p.category, p.status, p.first_projection_year, p.projection_years, p.data, p.created_at, p.updated_at);
    }
    const insDoc = db.prepare("INSERT INTO supporting_documents (id, project_report_id, file_name, stored_name, file_type, doc_category, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    for (const d of bundle.supportingDocuments || []) {
      insDoc.run(d.id, d.project_report_id, d.file_name, d.stored_name, d.file_type, d.doc_category, d.file_size, d.created_at);
    }
    const insAud = db.prepare("INSERT INTO audit_logs (id, project_report_id, entity_type, entity_id, field_name, old_value, new_value, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (const a of bundle.auditLogs || []) {
      insAud.run(a.id, a.project_report_id, a.entity_type, a.entity_id, a.field_name, a.old_value, a.new_value, a.reason || "", a.updated_at);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  let fileCount = 0;
  for (const [name, b64] of Object.entries(bundle.files || {})) {
    const target = safeUploadPath(name);
    if (target && typeof b64 === "string") {
      fs.writeFileSync(target, Buffer.from(b64, "base64"));
      fileCount++;
    }
  }
  return {
    businesses: bundle.businesses.length,
    projects: bundle.projectReports.length,
    files: fileCount
  };
}

// lib/validations/schemas.ts
import { z } from "zod";
var businessCategorySchema = z.enum([
  "MANUFACTURING",
  "TRADING",
  "SERVICES",
  "AGRICULTURE",
  "CONSTRUCTION",
  "TRANSPORT",
  "HOSPITALITY",
  "HEALTHCARE",
  "EDUCATION",
  "REAL_ESTATE",
  "OTHER"
]);
var constitutionSchema = z.enum([
  "PROPRIETORSHIP",
  "PARTNERSHIP",
  "LLP",
  "PRIVATE_LIMITED",
  "PUBLIC_LIMITED",
  "OPC",
  "HUF",
  "SOCIETY",
  "TRUST",
  "OTHER"
]);
var proposalNatureSchema = z.enum([
  "NEW_BUSINESS",
  "EXPANSION",
  "MODERNISATION_DIVERSIFICATION",
  "WORKING_CAPITAL",
  "TERM_LOAN",
  "TERM_LOAN_AND_WC"
]);
var settingsSchema = z.object({
  consultantName: z.string().max(150).default(""),
  firmName: z.string().max(200).default(""),
  address: z.string().max(500).default(""),
  phone: z.string().max(50).default(""),
  email: z.string().max(150).default(""),
  registrationDetails: z.string().max(200).default(""),
  logoFilename: z.string().max(200).nullable().default(null),
  defaultProjectionYears: z.number().int().min(1).max(10).default(5),
  defaultCurrencyScale: z.enum(["RUPEES", "THOUSANDS", "LAKHS", "CRORES"]).default("LAKHS"),
  defaultDepreciationMethod: z.enum(["SLM", "WDV"]).default("WDV"),
  defaultReportFormat: z.enum(["PDF", "EXCEL", "WORD"]).default("PDF"),
  defaultFirstFinancialYear: z.number().int().min(2e3).max(2100).default(2026),
  coverSubtitle: z.string().max(300).default("Bank Loan Project Report"),
  footerText: z.string().max(300).default("Prepared strictly from applicant-supplied information and assumptions."),
  disclaimerText: z.string().max(2e3).default(
    "This Project Report has been compiled solely on the basis of information, data, and financial assumptions provided by the applicant. Actual and provisional figures are distinguished from projections. Projections are estimates only and are not audited, certified, or guaranteed to receive financing."
  )
});
var businessCreateSchema = z.object({
  name: z.string().min(1, "Business name is required").max(200),
  tradeName: z.string().max(200).optional().default(""),
  constitution: constitutionSchema,
  category: businessCategorySchema,
  registeredAddress: z.string().max(500).optional().default(""),
  premisesAddress: z.string().max(500).optional().default(""),
  district: z.string().max(100).optional().default(""),
  state: z.string().max(100).optional().default(""),
  pinCode: z.string().max(12).optional().default(""),
  phone: z.string().max(30).optional().default(""),
  email: z.string().max(150).optional().default(""),
  pan: z.string().max(20).optional().default(""),
  gstin: z.string().max(25).optional().default(""),
  udyamNumber: z.string().max(30).optional().default(""),
  establishmentDate: z.string().max(30).optional().default(""),
  natureOfActivity: z.string().max(300).optional().default(""),
  nicCode: z.string().max(30).optional().default(""),
  website: z.string().max(200).optional().default(""),
  locations: z.array(z.any()).optional().default([]),
  promoters: z.array(z.any()).optional().default([])
});
var projectCreateSchema = z.object({
  businessId: z.string().optional(),
  title: z.string().min(1, "Report title is required").max(250),
  businessName: z.string().min(1, "Business name is required").max(200),
  category: businessCategorySchema,
  constitution: constitutionSchema,
  proposalNatures: z.array(proposalNatureSchema).min(1, "Select at least one proposal nature"),
  projectLocation: z.string().max(300).optional().default(""),
  firstProjectionYear: z.number().int().min(2e3).max(2100).default(2026),
  projectionYears: z.number().int().min(1).max(10).default(5)
});

// lib/formatting/indian.ts
var INDIAN_FY_MONTHS = [
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Jan",
  "Feb",
  "Mar"
];
function formatFYLabel(startYear) {
  const nextShort = String((startYear + 1) % 100).padStart(2, "0");
  return `FY ${startYear}-${nextShort}`;
}
function formatFYMonth(startYear, monthIndexInFY) {
  const clamped = Math.min(12, Math.max(1, Math.round(monthIndexInFY)));
  const monthName = INDIAN_FY_MONTHS[clamped - 1];
  const calYear = clamped <= 9 ? startYear : startYear + 1;
  return `${monthName} ${calYear}`;
}
function formatIndianNumber(value, decimals = 0) {
  if (!Number.isFinite(value)) return "0";
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  let formattedInt = intPart;
  if (intPart.length > 3) {
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formattedInt = `${grouped},${lastThree}`;
  }
  const withDec = decPart !== void 0 ? `${formattedInt}.${decPart}` : formattedInt;
  return isNeg ? `-${withDec}` : withDec;
}
function getScaleDivisor(scale) {
  switch (scale) {
    case "THOUSANDS":
      return 1e3;
    case "LAKHS":
      return 1e5;
    case "CRORES":
      return 1e7;
    case "RUPEES":
    default:
      return 1;
  }
}
function getScaleLabel(scale) {
  switch (scale) {
    case "THOUSANDS":
      return "\u20B9 in Thousands";
    case "LAKHS":
      return "\u20B9 in Lakhs";
    case "CRORES":
      return "\u20B9 in Crores";
    case "RUPEES":
    default:
      return "Exact \u20B9";
  }
}
function formatINR(valueInRupees, options = {}) {
  const { scale = "RUPEES", symbol = "\u20B9", showParensForNegative = false } = options;
  const divisor = getScaleDivisor(scale);
  const defaultDecimals = scale === "RUPEES" ? 0 : 2;
  const decimals = options.decimals ?? defaultDecimals;
  const scaled = Number.isFinite(valueInRupees) ? valueInRupees / divisor : 0;
  const normalized = Math.abs(scaled) < Math.pow(10, -(decimals + 2)) ? 0 : scaled;
  const absFormatted = formatIndianNumber(Math.abs(normalized), decimals);
  if (normalized < 0) {
    return showParensForNegative ? `(${symbol}${absFormatted})` : `-${symbol}${absFormatted}`;
  }
  return `${symbol}${absFormatted}`;
}
function formatPercent(value, decimals = 2) {
  if (!Number.isFinite(value)) return "0.00%";
  return `${value.toFixed(decimals)}%`;
}
function formatDSCR(value) {
  if (value === null || !Number.isFinite(value)) return "N/A";
  return `${value.toFixed(2)}x`;
}
function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// lib/financial-model/engine.ts
var BALANCE_TOLERANCE = 1;
function computeHistoricalPL(pl) {
  const totalRevenue = pl.useDirectTotals && pl.directTotalRevenue !== void 0 ? Number(pl.directTotalRevenue) || 0 : (Number(pl.sales) || 0) + (Number(pl.serviceIncome) || 0) + (Number(pl.otherOperatingIncome) || 0);
  const otherIncome = Number(pl.otherIncome) || 0;
  const totalDirectCost = pl.useDirectTotals && pl.directTotalDirectCost !== void 0 ? Number(pl.directTotalDirectCost) || 0 : (Number(pl.openingStock) || 0) + (Number(pl.purchases) || 0) + (Number(pl.directMaterialConsumption) || 0) + (Number(pl.directLabour) || 0) + (Number(pl.manufacturingExpenses) || 0) - (Number(pl.closingStock) || 0);
  const grossProfit = totalRevenue - totalDirectCost;
  const totalOperatingExpenses = pl.useDirectTotals && pl.directTotalOperatingExp !== void 0 ? Number(pl.directTotalOperatingExp) || 0 : (Number(pl.salaries) || 0) + (Number(pl.rent) || 0) + (Number(pl.electricity) || 0) + (Number(pl.repairsMaintenance) || 0) + (Number(pl.adminExpenses) || 0) + (Number(pl.sellingExpenses) || 0) + (Number(pl.transportation) || 0) + (Number(pl.insurance) || 0) + (Number(pl.otherOperatingExpenses) || 0);
  const ebitda = grossProfit + otherIncome - totalOperatingExpenses;
  const depreciation = Number(pl.depreciation) || 0;
  const ebit = ebitda - depreciation;
  const interest = Number(pl.interest) || 0;
  const otherNonOp = Number(pl.otherNonOperatingExpenses) || 0;
  const pbt = ebit - interest - otherNonOp;
  const incomeTax = Number(pl.incomeTax) || 0;
  const pat = pbt - incomeTax;
  return {
    ...pl,
    totalRevenue,
    totalDirectCost,
    grossProfit,
    totalOperatingExpenses,
    ebitda,
    ebit,
    pbt,
    pat
  };
}
function computeHistoricalBS(bs) {
  const netFixedAssets = (Number(bs.grossFixedAssets) || 0) - (Number(bs.accumulatedDepreciation) || 0);
  const totalCurrentAssets = (Number(bs.inventory) || 0) + (Number(bs.tradeReceivables) || 0) + (Number(bs.cashAndBank) || 0) + (Number(bs.loansAndAdvances) || 0) + (Number(bs.otherCurrentAssets) || 0);
  const totalAssets = netFixedAssets + (Number(bs.investments) || 0) + totalCurrentAssets + (Number(bs.otherAssets) || 0) + (Number(bs.adjustmentAmount) || 0);
  const totalEquity = (Number(bs.capital) || 0) + (Number(bs.reservesAndSurplus) || 0);
  const totalCurrentLiabilities = (Number(bs.shortTermBorrowings) || 0) + (Number(bs.tradePayables) || 0) + (Number(bs.otherCurrentLiabilities) || 0);
  const totalEquityAndLiabilities = totalEquity + (Number(bs.longTermBorrowings) || 0) + totalCurrentLiabilities + (Number(bs.otherLiabilities) || 0);
  const difference = totalAssets - totalEquityAndLiabilities;
  return {
    ...bs,
    netFixedAssets,
    totalCurrentAssets,
    totalAssets,
    totalEquity,
    totalCurrentLiabilities,
    totalEquityAndLiabilities,
    difference,
    isBalanced: Math.abs(difference) <= BALANCE_TOLERANCE
  };
}
function computeRevenueForYear(params) {
  const { yearIndex, method, baseYearRevenue, prevYearRevenue, growthRatePct, manualOverride, items } = params;
  if (manualOverride !== null && manualOverride !== void 0 && Number.isFinite(manualOverride)) {
    return {
      revenue: Math.max(0, manualOverride),
      overridden: true,
      formulaNote: "Manual override applied",
      totalUnits: 0
    };
  }
  if (method === "OPERATIONAL_CAPACITY" && items.length > 0) {
    let totalRevenue = 0;
    let totalUnits = 0;
    for (const item of items) {
      const cap = Math.max(0, Number(item.capacityPerYear) || 0);
      const util = Math.max(0, Number(item.utilisationByYear?.[yearIndex] ?? item.utilisationByYear?.[0] ?? 0)) / 100;
      const escalation = Math.max(-99, Number(item.priceEscalationPct) || 0) / 100;
      const basePrice = Math.max(0, Number(item.sellingPricePerUnit) || 0);
      const effectivePrice = basePrice * Math.pow(1 + escalation, yearIndex);
      const effectiveUnits = cap * util;
      totalUnits += effectiveUnits;
      totalRevenue += effectiveUnits * effectivePrice;
    }
    return {
      revenue: Math.max(0, totalRevenue),
      overridden: false,
      formulaNote: "Sum of (Capacity \xD7 Utilisation % \xD7 Selling Price)",
      totalUnits
    };
  }
  const base = yearIndex === 0 ? Math.max(0, Number(baseYearRevenue) || 0) : Math.max(0, prevYearRevenue);
  const g = (Number(growthRatePct) || 0) / 100;
  const computed = Math.max(0, base * (1 + g));
  return {
    revenue: computed,
    overridden: false,
    formulaNote: yearIndex === 0 ? `Base Year (${base.toFixed(0)}) \xD7 (1 + ${growthRatePct || 0}%)` : `Prior Year \xD7 (1 + ${growthRatePct || 0}%)`,
    totalUnits: 0
  };
}
function computeDepreciationSchedule(assets, years, options) {
  const firstYear = options.firstProjectionYear;
  const states = assets.map((asset) => {
    const isOpening = asset.isExistingAsset || asset.acquisitionYear < firstYear || options.isNewBusiness && asset.acquisitionYear === firstYear;
    if (isOpening) {
      const accum = Math.max(0, Math.min(Number(asset.cost) || 0, Number(asset.openingAccumulatedDepreciation) || 0));
      return {
        asset,
        grossCost: Math.max(0, Number(asset.cost) || 0),
        accumDep: accum,
        wdv: Math.max(0, (Number(asset.cost) || 0) - accum),
        active: true
      };
    }
    return {
      asset,
      grossCost: 0,
      accumDep: 0,
      wdv: 0,
      active: false
    };
  });
  const openingGrossFromAssets = states.reduce((s, st) => s + st.grossCost, 0);
  const openingAccumFromAssets = states.reduce((s, st) => s + st.accumDep, 0);
  const schedule = [];
  const cashCapexByYear = [];
  const disposalBookValueByYear = [];
  const disposalGrossByYear = [];
  const disposalAccumDepByYear = [];
  for (let yi = 0; yi < years.length; yi++) {
    const fy = years[yi];
    let openingGrossBlock = 0;
    let additions = 0;
    let disposalsGross = 0;
    let disposalsAccumDep = 0;
    let disposalsBookValue = 0;
    let openingAccumulatedDep = 0;
    let totalDepreciation = 0;
    const rows = [];
    for (const st of states) {
      const a = st.asset;
      const cost = Math.max(0, Number(a.cost) || 0);
      const salvage = Math.max(0, Math.min(cost, Number(a.salvageValue) || 0));
      if (a.disposalYear && a.disposalYear < fy) {
        st.active = false;
        continue;
      }
      let addedThisYear = 0;
      const acquiredThisYearAsNewCapex = !st.active && !a.isExistingAsset && a.acquisitionYear === fy;
      if (acquiredThisYearAsNewCapex) {
        addedThisYear = cost;
        st.grossCost = cost;
        st.accumDep = 0;
        st.wdv = cost;
        st.active = true;
      }
      if (!st.active) continue;
      const openGross = acquiredThisYearAsNewCapex ? 0 : st.grossCost;
      const openAccum = acquiredThisYearAsNewCapex ? 0 : st.accumDep;
      const openWDV = acquiredThisYearAsNewCapex ? 0 : st.wdv;
      openingGrossBlock += openGross;
      openingAccumulatedDep += openAccum;
      additions += addedThisYear;
      if (a.disposalYear && a.disposalYear === fy) {
        disposalsGross += st.grossCost;
        disposalsAccumDep += st.accumDep;
        disposalsBookValue += st.wdv;
        rows.push({
          assetId: a.id,
          description: a.description || a.category,
          category: a.category,
          method: a.depreciationMethod,
          rateOrLifeLabel: a.depreciationMethod === "SLM" ? `${a.usefulLifeYears} yrs` : `${a.depreciationRatePct}% WDV`,
          openingWDV: openWDV,
          addition: addedThisYear,
          disposal: st.wdv,
          depreciation: 0,
          closingWDV: 0
        });
        st.grossCost = 0;
        st.accumDep = 0;
        st.wdv = 0;
        st.active = false;
        continue;
      }
      let dep = 0;
      const basisForDep = openWDV + addedThisYear;
      const maxDep = Math.max(0, basisForDep - salvage);
      if (a.category === "LAND" || maxDep <= 0) {
        dep = 0;
      } else if (a.depreciationMethod === "SLM") {
        const depreciableBase = Math.max(0, cost - salvage);
        if (Number(a.usefulLifeYears) > 0) {
          dep = depreciableBase / Number(a.usefulLifeYears);
        } else if (Number(a.depreciationRatePct) > 0) {
          dep = depreciableBase * (Number(a.depreciationRatePct) / 100);
        }
      } else {
        const rate = Math.max(0, Number(a.depreciationRatePct) || 0) / 100;
        dep = basisForDep * rate;
      }
      if (acquiredThisYearAsNewCapex && a.halfYearRuleOnAddition) {
        dep = dep * 0.5;
      }
      dep = Math.min(maxDep, Math.max(0, dep));
      st.accumDep += dep;
      st.wdv = Math.max(0, st.grossCost - st.accumDep);
      totalDepreciation += dep;
      rows.push({
        assetId: a.id,
        description: a.description || a.category,
        category: a.category,
        method: a.depreciationMethod,
        rateOrLifeLabel: a.category === "LAND" ? "Non-depreciable" : a.depreciationMethod === "SLM" ? `${a.usefulLifeYears > 0 ? `${a.usefulLifeYears} yrs` : `${a.depreciationRatePct}%`} SLM` : `${a.depreciationRatePct}% WDV`,
        openingWDV: openWDV,
        addition: addedThisYear,
        disposal: 0,
        depreciation: dep,
        closingWDV: st.wdv
      });
    }
    const closingGrossBlock = openingGrossBlock + additions - disposalsGross;
    const closingAccumulatedDep = openingAccumulatedDep + totalDepreciation - disposalsAccumDep;
    const closingNetBlock = closingGrossBlock - closingAccumulatedDep;
    cashCapexByYear.push(additions);
    disposalBookValueByYear.push(disposalsBookValue);
    disposalGrossByYear.push(disposalsGross);
    disposalAccumDepByYear.push(disposalsAccumDep);
    schedule.push({
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      openingGrossBlock,
      additions,
      disposals: disposalsGross,
      closingGrossBlock,
      openingAccumulatedDep,
      totalDepreciation,
      closingAccumulatedDep,
      closingNetBlock,
      assets: rows
    });
  }
  return {
    schedule,
    cashCapexByYear,
    disposalBookValueByYear,
    disposalGrossByYear,
    disposalAccumDepByYear,
    openingGrossFromAssets,
    openingAccumFromAssets
  };
}
function getFrequencyMonths(freq) {
  switch (freq) {
    case "MONTHLY":
      return 1;
    case "QUARTERLY":
      return 3;
    case "HALF_YEARLY":
      return 6;
    case "ANNUAL":
    default:
      return 12;
  }
}
function computeLoanSchedule(loan, years) {
  const principalAmount = Math.max(0, Number(loan.amount) || 0);
  const annualRate = Math.max(0, Number(loan.interestRatePct) || 0) / 100;
  const monthlyRate = annualRate / 12;
  const freqMonths = getFrequencyMonths(loan.repaymentFrequency);
  const moratoriumMonths = Math.max(0, Math.round(Number(loan.moratoriumMonths) || 0));
  const tenureMonths = Math.max(0, Math.round(Number(loan.repaymentTenureMonths) || 0));
  const disbYear = Number(loan.disbursementYear) || years[0];
  const disbMonth = Math.min(12, Math.max(1, Math.round(Number(loan.disbursementMonth) || 1)));
  const totalPeriods = tenureMonths > 0 ? Math.max(1, Math.ceil(tenureMonths / freqMonths)) : 0;
  const periodicRate = annualRate * (freqMonths / 12);
  let emiPerPeriod = 0;
  if (loan.repaymentMethod === "EMI" && totalPeriods > 0 && principalAmount > 0) {
    if (periodicRate === 0) {
      emiPerPeriod = principalAmount / totalPeriods;
    } else {
      const factor = Math.pow(1 + periodicRate, totalPeriods);
      emiPerPeriod = principalAmount * periodicRate * factor / (factor - 1);
    }
  }
  const equalPrincipalPerPeriod = loan.repaymentMethod === "EQUAL_PRINCIPAL" && totalPeriods > 0 ? principalAmount / totalPeriods : 0;
  const firstSimYear = Math.min(disbYear, years[0]);
  const lastSimYear = years[years.length - 1];
  let balance = 0;
  let disbursed = false;
  let monthsSinceDisb = 0;
  let accruedInterestInPeriod = 0;
  let repaymentPeriodCount = 0;
  const periodRows = [];
  const fyAgg = /* @__PURE__ */ new Map();
  for (const fy of years) {
    fyAgg.set(fy, { opening: null, disbursement: 0, interest: 0, principal: 0, closing: 0, periods: [] });
  }
  let globalIdx = 0;
  for (let fy = firstSimYear; fy <= lastSimYear; fy++) {
    for (let m = 1; m <= 12; m++) {
      globalIdx++;
      const isDisbMonth = !disbursed && fy === disbYear && m === disbMonth;
      const openingBefore = balance;
      let disbursementThisMonth = 0;
      if (isDisbMonth && principalAmount > 0) {
        disbursed = true;
        disbursementThisMonth = principalAmount;
        balance += principalAmount;
        monthsSinceDisb = 0;
      }
      if (!disbursed || balance <= 1e-4 && disbursementThisMonth === 0) {
        if (fyAgg.has(fy)) {
          const agg = fyAgg.get(fy);
          if (agg.opening === null) agg.opening = balance;
          agg.closing = balance;
        }
        continue;
      }
      monthsSinceDisb += 1;
      const inMoratorium = monthsSinceDisb <= moratoriumMonths;
      const monthInterest = balance * monthlyRate;
      accruedInterestInPeriod += monthInterest;
      let interestReported = 0;
      let principalPaid = 0;
      if (inMoratorium) {
        if (loan.treatInterestInMoratoriumAsExpense) {
          interestReported = monthInterest;
          accruedInterestInPeriod = 0;
        } else {
          interestReported = monthInterest;
          balance += monthInterest;
          accruedInterestInPeriod = 0;
        }
      } else if (loan.repaymentMethod === "CUSTOM") {
        interestReported = monthInterest;
        accruedInterestInPeriod = 0;
        const yearlyCustom = Math.max(0, Number(loan.customPrincipalByYear?.[fy]) || 0);
        const monthlyCustom = yearlyCustom / 12;
        principalPaid = Math.min(balance, monthlyCustom);
        balance = Math.max(0, balance - principalPaid);
      } else if (tenureMonths === 0) {
        interestReported = monthInterest;
        accruedInterestInPeriod = 0;
      } else {
        const monthsIntoRepayment = monthsSinceDisb - moratoriumMonths;
        interestReported = monthInterest;
        const isBoundary = monthsIntoRepayment % freqMonths === 0 || monthsIntoRepayment === tenureMonths;
        if (isBoundary && balance > 0) {
          repaymentPeriodCount += 1;
          if (repaymentPeriodCount >= totalPeriods) {
            principalPaid = balance;
          } else if (loan.repaymentMethod === "EMI") {
            principalPaid = Math.min(balance, Math.max(0, emiPerPeriod - accruedInterestInPeriod));
          } else {
            principalPaid = Math.min(balance, equalPrincipalPerPeriod);
          }
          balance = Math.max(0, balance - principalPaid);
          accruedInterestInPeriod = 0;
        }
      }
      const row = {
        periodIndex: globalIdx,
        financialYear: fy,
        fyLabel: formatFYLabel(fy),
        monthIndexInFY: m,
        dateLabel: formatFYMonth(fy, m),
        openingBalance: openingBefore,
        disbursement: disbursementThisMonth,
        interest: interestReported,
        principal: principalPaid,
        totalPayment: interestReported + principalPaid,
        closingBalance: balance,
        isMoratorium: inMoratorium
      };
      if (years.includes(fy)) {
        periodRows.push(row);
        const agg = fyAgg.get(fy);
        if (agg.opening === null) agg.opening = openingBefore;
        agg.disbursement += disbursementThisMonth;
        agg.interest += interestReported;
        agg.principal += principalPaid;
        agg.closing = balance;
        agg.periods.push(row);
      }
    }
  }
  const yearSummaries = years.map((fy) => {
    const agg = fyAgg.get(fy);
    return {
      loanId: loan.id,
      loanName: loan.name || "Term Loan",
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      openingBalance: agg.opening ?? 0,
      disbursement: agg.disbursement,
      interest: agg.interest,
      principal: agg.principal,
      totalDebtService: agg.interest + agg.principal,
      closingBalance: agg.closing,
      periods: agg.periods
    };
  });
  return { yearSummaries, periodRows };
}
function computeDSCRRow(params) {
  const cashAccrualAvailable = params.pat + params.depreciation + params.interestOnTermLoans;
  const totalDebtService = params.principalRepayment + params.interestOnTermLoans;
  let dscr = null;
  let statusNote = "Calculated";
  if (totalDebtService <= 1e-4) {
    dscr = null;
    statusNote = "No term debt servicing in year (excluded from average)";
  } else if (cashAccrualAvailable < 0) {
    dscr = cashAccrualAvailable / totalDebtService;
    statusNote = "Negative cash accrual \u2014 review profitability and repayment structure";
  } else {
    dscr = cashAccrualAvailable / totalDebtService;
    statusNote = "Calculated";
  }
  return {
    financialYear: params.financialYear,
    fyLabel: formatFYLabel(params.financialYear),
    pat: params.pat,
    depreciation: params.depreciation,
    interestOnTermLoans: params.interestOnTermLoans,
    cashAccrualAvailable,
    principalRepayment: params.principalRepayment,
    totalDebtService,
    dscr,
    statusNote
  };
}
function runFinancialEngine(project) {
  const n = Math.max(1, Math.min(10, Math.round(project.projectionYears || 5)));
  const firstFY = Math.round(project.firstProjectionYear || 2026);
  const years = Array.from({ length: n }, (_, i) => firstFY + i);
  const fyLabels = years.map(formatFYLabel);
  const isExisting = isExistingBusinessProposal(project.proposalNatures);
  const projectCostByCategory = {
    LAND_BUILDING: 0,
    PLANT_MACHINERY: 0,
    OTHER_FIXED_ASSETS: 0,
    OTHER_PROJECT_EXPENSES: 0,
    WORKING_CAPITAL: 0,
    CUSTOM: 0
  };
  for (const item of project.projectCosts) {
    const amt = Math.max(0, Number(item.amount) || 0);
    projectCostByCategory[item.category] = (projectCostByCategory[item.category] || 0) + amt;
  }
  const totalProjectCost = Object.values(projectCostByCategory).reduce((a, b) => a + b, 0);
  const financeByType = {
    PROMOTER_CONTRIBUTION: 0,
    PARTNER_DIRECTOR_CONTRIBUTION: 0,
    TERM_LOAN: 0,
    WORKING_CAPITAL_LOAN: 0,
    UNSECURED_LOAN: 0,
    SUBSIDY: 0,
    OTHER: 0
  };
  let anticipatedSubsidyAmount = 0;
  let totalAssuredMeansOfFinance = 0;
  for (const src of project.financeSources) {
    const amt = Math.max(0, Number(src.amount) || 0);
    financeByType[src.sourceType] = (financeByType[src.sourceType] || 0) + amt;
    if (src.sourceType === "SUBSIDY" && src.status === "ANTICIPATED") {
      anticipatedSubsidyAmount += amt;
    } else {
      totalAssuredMeansOfFinance += amt;
    }
  }
  const totalMeansOfFinance = Object.values(financeByType).reduce((a, b) => a + b, 0);
  const projectCostFinanceDifference = totalProjectCost - totalAssuredMeansOfFinance;
  const isProjectCostBalanced = Math.abs(projectCostFinanceDifference) <= BALANCE_TOLERANCE;
  const sortedHist = [...project.historicalFinancials].sort((a, b) => a.financialYear - b.financialYear);
  const historicalPL = sortedHist.map((h) => ({
    financialYear: h.financialYear,
    fyLabel: formatFYLabel(h.financialYear),
    status: h.status,
    data: computeHistoricalPL(h.pl)
  }));
  const historicalBS = sortedHist.map((h) => ({
    financialYear: h.financialYear,
    fyLabel: formatFYLabel(h.financialYear),
    status: h.status,
    data: computeHistoricalBS(h.bs)
  }));
  const latestHistBS = historicalBS.length > 0 ? historicalBS[historicalBS.length - 1].data : null;
  const projectCostFixedTotal = (projectCostByCategory.LAND_BUILDING || 0) + (projectCostByCategory.PLANT_MACHINERY || 0) + (projectCostByCategory.OTHER_FIXED_ASSETS || 0);
  const depResult = computeDepreciationSchedule(project.assumptions.assets || [], years, {
    isNewBusiness: !isExisting,
    firstProjectionYear: firstFY,
    openingProjectCostFixedTotal: projectCostFixedTotal
  });
  const termLoans = (project.assumptions.loans || []).filter((l) => !l.isWorkingCapital);
  const loanSchedulesByYear = [];
  const allLoanPeriodRows = {};
  const termLoanInterestByYear = Array(n).fill(0);
  const termLoanPrincipalByYear = Array(n).fill(0);
  const termLoanClosingByYear = Array(n).fill(0);
  const termLoanOpeningBeforeYear0 = { value: 0 };
  for (const loan of termLoans) {
    const res = computeLoanSchedule(loan, years);
    allLoanPeriodRows[loan.id] = res.periodRows;
    res.yearSummaries.forEach((ys, yi) => {
      loanSchedulesByYear.push(ys);
      termLoanInterestByYear[yi] += ys.interest;
      termLoanPrincipalByYear[yi] += ys.principal;
      termLoanClosingByYear[yi] += ys.closingBalance;
      if (yi === 0 && ys.disbursement === 0) {
        termLoanOpeningBeforeYear0.value += ys.openingBalance;
      }
    });
  }
  const useHistOpening = Boolean(project.assumptions.useOpeningFromHistorical && latestHistBS);
  const openingFixedGross = useHistOpening ? Math.max(0, Number(latestHistBS.grossFixedAssets) || 0) : projectCostFixedTotal > 0 ? projectCostFixedTotal : depResult.openingGrossFromAssets;
  const openingFixedAccum = useHistOpening ? Math.max(0, Number(latestHistBS.accumulatedDepreciation) || 0) : depResult.openingAccumFromAssets;
  const openingPrelim = useHistOpening ? 0 : projectCostByCategory.OTHER_PROJECT_EXPENSES || 0;
  const loanDisbursedInYear0 = loanSchedulesByYear.filter((s) => s.financialYear === firstFY).reduce((acc, s) => acc + s.disbursement, 0);
  const openShareCapRaw = useHistOpening ? latestHistBS.capital : (financeByType.PROMOTER_CONTRIBUTION || 0) + (financeByType.PARTNER_DIRECTOR_CONTRIBUTION || 0);
  const openShareCapital = project.assumptions.openingOverrides.capital !== null && project.assumptions.openingOverrides.capital !== void 0 ? project.assumptions.openingOverrides.capital : openShareCapRaw;
  const openReservesRaw = useHistOpening ? latestHistBS.reservesAndSurplus : 0;
  const openReserves = project.assumptions.openingOverrides.reservesAndSurplus !== null && project.assumptions.openingOverrides.reservesAndSurplus !== void 0 ? project.assumptions.openingOverrides.reservesAndSurplus : openReservesRaw;
  const assuredSubsidy = (financeByType.SUBSIDY || 0) - anticipatedSubsidyAmount;
  const openTermLoan = useHistOpening ? latestHistBS.longTermBorrowings : loanDisbursedInYear0 > 0 ? 0 : financeByType.TERM_LOAN || 0;
  const openUnsecured = useHistOpening ? 0 : financeByType.UNSECURED_LOAN || 0;
  const openSubsidy = useHistOpening ? 0 : Math.max(0, assuredSubsidy);
  const openOtherNCL = useHistOpening ? latestHistBS.otherLiabilities : financeByType.OTHER || 0;
  const openWC = useHistOpening ? latestHistBS.shortTermBorrowings : financeByType.WORKING_CAPITAL_LOAN || 0;
  const openCreditors = useHistOpening ? latestHistBS.tradePayables : 0;
  const openOtherCL = useHistOpening ? latestHistBS.otherCurrentLiabilities : 0;
  const openInventory = useHistOpening ? latestHistBS.inventory : 0;
  const openReceivables = useHistOpening ? latestHistBS.tradeReceivables : 0;
  const openLoansAdv = useHistOpening ? latestHistBS.loansAndAdvances : 0;
  const openOtherCA = useHistOpening ? latestHistBS.otherCurrentAssets : projectCostByCategory.CUSTOM || 0;
  const openInvestments = useHistOpening ? latestHistBS.investments : 0;
  const defaultOpenCash = useHistOpening ? latestHistBS.cashAndBank : (projectCostByCategory.WORKING_CAPITAL || 0) - (loanDisbursedInYear0 > 0 ? loanDisbursedInYear0 : 0);
  const openCash = project.assumptions.openingOverrides.cashAndBank !== null && project.assumptions.openingOverrides.cashAndBank !== void 0 ? project.assumptions.openingOverrides.cashAndBank : defaultOpenCash;
  const openTotalEquity = openShareCapital + openReserves;
  const openTotalCL = openWC + openCreditors + openOtherCL;
  const openTotalEL = openTotalEquity + openTermLoan + openUnsecured + openSubsidy + openOtherNCL + openTotalCL;
  const openNetFixed = openingFixedGross - openingFixedAccum;
  const openTotalCA = openInventory + openReceivables + openCash + openLoansAdv + openOtherCA;
  const openTotalAssets = openNetFixed + openInvestments + openingPrelim + openTotalCA + (useHistOpening ? latestHistBS.otherAssets : 0);
  const openingBalanceSheet = {
    financialYear: firstFY - 1,
    fyLabel: `Opening (${formatFYLabel(firstFY - 1)})`,
    shareCapital: openShareCapital,
    additionalCapitalCumulative: 0,
    reservesAndSurplus: openReserves,
    totalEquity: openTotalEquity,
    termLoansClosing: openTermLoan,
    unsecuredLoans: openUnsecured,
    subsidyReserve: openSubsidy,
    otherNonCurrentLiabilities: openOtherNCL,
    workingCapitalBorrowings: openWC,
    tradeCreditors: openCreditors,
    otherCurrentLiabilities: openOtherCL,
    totalCurrentLiabilities: openTotalCL,
    totalEquityAndLiabilities: openTotalEL,
    grossFixedAssets: openingFixedGross,
    accumulatedDepreciation: openingFixedAccum,
    netFixedAssets: openNetFixed,
    investments: openInvestments,
    preliminaryExpensesClosing: openingPrelim,
    inventory: openInventory,
    tradeReceivables: openReceivables,
    cashAndBank: openCash,
    loansAndAdvances: openLoansAdv,
    otherCurrentAssets: openOtherCA + (useHistOpening ? latestHistBS.otherAssets : 0),
    totalCurrentAssets: openTotalCA + (useHistOpening ? latestHistBS.otherAssets : 0),
    manualAdjustment: 0,
    manualAdjustmentNote: "",
    totalAssets: openTotalAssets,
    difference: openTotalAssets - openTotalEL,
    isBalanced: Math.abs(openTotalAssets - openTotalEL) <= BALANCE_TOLERANCE,
    unbalancedCauses: Math.abs(openTotalAssets - openTotalEL) > BALANCE_TOLERANCE ? [
      useHistOpening ? "Latest historical Balance Sheet is not balanced." : "Total Project Cost does not equal Total Assured Means of Finance (check anticipated subsidy exclusion or missing funding sources)."
    ] : [],
    overriddenLines: []
  };
  const projectedPL = [];
  const projectedBS = [];
  const dscrSchedule = [];
  const totalUnitsByYear = [];
  let prevRevenue = Number(project.assumptions.baseYearRevenue) || 0;
  let prevBS = openingBalanceSheet;
  let carryForwardLossPool = 0;
  const prevExpenseAmountByKey = {};
  const wcCfg = project.assumptions.workingCapital;
  const amortYears = Math.max(0, Math.round(Number(wcCfg.preliminaryExpenseAmortYears) || 0));
  const annualPrelimAmortDefault = amortYears > 0 ? openingPrelim / amortYears : 0;
  for (let yi = 0; yi < n; yi++) {
    const fy = years[yi];
    const growthPct = Number(project.assumptions.revenueGrowthByYear?.[yi]) || 0;
    const revOverride = project.assumptions.revenueOverrides?.[yi] ?? null;
    const revRes = computeRevenueForYear({
      yearIndex: yi,
      method: project.assumptions.revenueMethod,
      baseYearRevenue: Number(project.assumptions.baseYearRevenue) || 0,
      prevYearRevenue: prevRevenue,
      growthRatePct: growthPct,
      manualOverride: revOverride,
      items: project.technical.items || []
    });
    const revenue = revRes.revenue;
    prevRevenue = revenue;
    totalUnitsByYear.push(revRes.totalUnits);
    const otherIncome = Math.max(0, Number(project.assumptions.otherIncomeByYear?.[yi]) || 0);
    const totalIncome = revenue + otherIncome;
    let directCosts = 0;
    let employeeExpenses = 0;
    let otherOperatingExpenses = 0;
    const expenseBreakdown = [];
    for (const exp of project.assumptions.expenses || []) {
      const isOverridden = Boolean(exp.isManualOverrideByYear?.[yi]);
      let amount = 0;
      if (isOverridden) {
        amount = Math.max(0, Number(exp.byYear?.[yi]) || 0);
      } else {
        switch (exp.method) {
          case "PERCENT_OF_REVENUE": {
            const pct = Number(exp.byYear?.[yi] ?? exp.baseValue) || 0;
            const effectivePct = yi === 0 && exp.byYear?.[0] ? exp.byYear[0] : exp.byYear?.[yi] !== void 0 && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue;
            amount = revenue * ((Number(effectivePct) || Number(pct) || 0) / 100);
            break;
          }
          case "FIXED_AMOUNT": {
            const val = exp.byYear?.[yi] && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue;
            amount = Math.max(0, Number(val) || 0);
            break;
          }
          case "GROWTH_RATE": {
            if (yi === 0) {
              const baseAmt = exp.byYear?.[0] && exp.byYear[0] !== 0 ? exp.byYear[0] : exp.baseValue;
              amount = Math.max(0, Number(baseAmt) || 0);
            } else {
              const prevAmt = prevExpenseAmountByKey[exp.key] ?? (Number(exp.baseValue) || 0);
              const gPct = Number(exp.growthRatePct) || 0;
              amount = Math.max(0, prevAmt * (1 + gPct / 100));
            }
            break;
          }
          case "PER_UNIT": {
            const perUnit = exp.byYear?.[yi] && exp.byYear[yi] !== 0 ? exp.byYear[yi] : exp.baseValue;
            const units = revRes.totalUnits > 0 ? revRes.totalUnits : 0;
            amount = Math.max(0, units * (Number(perUnit) || 0));
            break;
          }
        }
      }
      prevExpenseAmountByKey[exp.key] = amount;
      expenseBreakdown.push({ key: exp.key, label: exp.label, group: exp.group, amount, overridden: isOverridden });
      if (exp.group === "DIRECT") directCosts += amount;
      else if (exp.group === "EMPLOYEE") employeeExpenses += amount;
      else otherOperatingExpenses += amount;
    }
    const grossProfit = revenue - directCosts;
    const ebitda = grossProfit + otherIncome - employeeExpenses - otherOperatingExpenses;
    const depreciation = depResult.schedule[yi].totalDepreciation;
    const preliminaryAmortisation = Math.min(prevBS.preliminaryExpensesClosing, annualPrelimAmortDefault);
    const ebit = ebitda - depreciation - preliminaryAmortisation;
    const termLoanInterest = termLoanInterestByYear[yi] || 0;
    const wcLimit = Number(wcCfg.workingCapitalLoanLimit) || 0;
    const wcUtilPct = Number(wcCfg.workingCapitalUtilisationPctByYear?.[yi] ?? 100) / 100;
    const wcBorrowing = wcLimit > 0 ? Math.max(0, wcLimit * wcUtilPct) : prevBS.workingCapitalBorrowings;
    const wcRate = Math.max(0, Number(wcCfg.workingCapitalInterestPct) || 0) / 100;
    const workingCapitalInterest = wcBorrowing * wcRate;
    const totalFinanceCosts = termLoanInterest + workingCapitalInterest;
    const pbt = ebit - totalFinanceCosts;
    let taxableIncome = pbt;
    if (project.assumptions.carryForwardLoss) {
      if (pbt < 0) {
        carryForwardLossPool += Math.abs(pbt);
        taxableIncome = 0;
      } else {
        const offset = Math.min(carryForwardLossPool, pbt);
        carryForwardLossPool -= offset;
        taxableIncome = pbt - offset;
      }
    } else {
      taxableIncome = Math.max(0, pbt);
    }
    const taxRatePct = Math.max(0, Number(project.assumptions.taxRatePctByYear?.[yi]) || 0);
    const taxOverride = project.assumptions.taxOverrides?.[yi] ?? null;
    const isTaxOverridden = taxOverride !== null && taxOverride !== void 0 && Number.isFinite(taxOverride);
    const incomeTax = isTaxOverridden ? Math.max(0, Number(taxOverride)) : taxableIncome > 0 ? taxableIncome * (taxRatePct / 100) : 0;
    const pat = pbt - incomeTax;
    const plYear = {
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      revenueFromOperations: revenue,
      isRevenueOverridden: revRes.overridden,
      revenueFormulaNote: revRes.formulaNote,
      otherIncome,
      totalIncome,
      directCosts,
      grossProfit,
      grossProfitMarginPct: revenue > 0 ? grossProfit / revenue * 100 : 0,
      employeeExpenses,
      otherOperatingExpenses,
      expenseBreakdown,
      ebitda,
      ebitdaMarginPct: revenue > 0 ? ebitda / revenue * 100 : 0,
      depreciation,
      preliminaryAmortisation,
      ebit,
      termLoanInterest,
      workingCapitalInterest,
      totalFinanceCosts,
      pbt,
      taxableIncome,
      taxRatePct,
      incomeTax,
      isTaxOverridden,
      pat,
      netProfitMarginPct: revenue > 0 ? pat / revenue * 100 : 0
    };
    projectedPL.push(plYear);
    const bsOverrides = project.assumptions.manualBalanceSheetOverrides || {};
    const getOverride = (key) => {
      const val = bsOverrides[key]?.[yi];
      return val !== null && val !== void 0 && Number.isFinite(val) ? Number(val) : null;
    };
    const overriddenLines = [];
    const depYr = depResult.schedule[yi];
    const grossFixedAssets = prevBS.grossFixedAssets + depYr.additions - depYr.disposals;
    const accumulatedDepreciation = prevBS.accumulatedDepreciation + depYr.totalDepreciation - depResult.disposalAccumDepByYear[yi];
    const netFixedAssets = grossFixedAssets - accumulatedDepreciation;
    const preliminaryExpensesClosing = Math.max(0, prevBS.preliminaryExpensesClosing - preliminaryAmortisation);
    const addCapThisYear = Math.max(0, Number(project.assumptions.additionalCapitalByYear?.[yi]) || 0);
    const drawingsThisYear = Math.max(0, Number(project.assumptions.drawingsOrDividendsByYear?.[yi]) || 0);
    const shareCapitalOv = getOverride("shareCapital");
    const shareCapital = shareCapitalOv ?? prevBS.shareCapital;
    if (shareCapitalOv !== null) overriddenLines.push("Share / Proprietor Capital");
    const additionalCapitalCumulative = prevBS.additionalCapitalCumulative + addCapThisYear;
    const reservesOv = getOverride("reservesAndSurplus");
    const reservesAndSurplus = reservesOv ?? prevBS.reservesAndSurplus + pat - drawingsThisYear;
    if (reservesOv !== null) overriddenLines.push("Reserves & Surplus");
    const totalEquity = shareCapital + additionalCapitalCumulative + reservesAndSurplus;
    const termLoanOv = getOverride("termLoansClosing");
    const termLoansFromSchedule = termLoans.length > 0 ? termLoanClosingByYear[yi] : prevBS.termLoansClosing;
    const termLoansClosing = termLoanOv ?? termLoansFromSchedule;
    if (termLoanOv !== null) overriddenLines.push("Term Loans");
    const unsecuredOv = getOverride("unsecuredLoans");
    const unsecuredLoans = unsecuredOv ?? prevBS.unsecuredLoans;
    if (unsecuredOv !== null) overriddenLines.push("Unsecured Loans");
    const subsidyReserve = prevBS.subsidyReserve;
    const otherNCLInput = Number(wcCfg.otherLiabilitiesByYear?.[yi]) || 0;
    const otherNonCurrentLiabilities = otherNCLInput > 0 ? otherNCLInput : prevBS.otherNonCurrentLiabilities;
    const wcOv = getOverride("workingCapitalBorrowings");
    const workingCapitalBorrowings = wcOv ?? wcBorrowing;
    if (wcOv !== null) overriddenLines.push("Working Capital Borrowings");
    const invDefault = wcCfg.inventoryDays > 0 ? directCosts * (wcCfg.inventoryDays / 365) : prevBS.inventory;
    const invOv = getOverride("inventory");
    const inventory = invOv ?? invDefault;
    if (invOv !== null) overriddenLines.push("Inventory");
    const recDefault = wcCfg.debtorDays > 0 ? revenue * (wcCfg.debtorDays / 365) : prevBS.tradeReceivables;
    const recOv = getOverride("tradeReceivables");
    const tradeReceivables = recOv ?? recDefault;
    if (recOv !== null) overriddenLines.push("Trade Receivables");
    const credDefault = wcCfg.creditorDays > 0 ? directCosts * (wcCfg.creditorDays / 365) : prevBS.tradeCreditors;
    const credOv = getOverride("tradeCreditors");
    const tradeCreditors = credOv ?? credDefault;
    if (credOv !== null) overriddenLines.push("Trade Creditors");
    const otherCLInput = Number(wcCfg.otherCurrentLiabilitiesByYear?.[yi]) || 0;
    const otherCurrentLiabilities = otherCLInput > 0 ? otherCLInput : prevBS.otherCurrentLiabilities;
    const loansAdvInput = Number(wcCfg.loansAndAdvancesByYear?.[yi]) || 0;
    const loansAndAdvances = loansAdvInput > 0 ? loansAdvInput : prevBS.loansAndAdvances;
    const otherCAInput = Number(wcCfg.otherCurrentAssetsByYear?.[yi]) || 0;
    const otherCurrentAssets = otherCAInput > 0 ? otherCAInput : prevBS.otherCurrentAssets;
    const investInput = Number(wcCfg.investmentsByYear?.[yi]) || 0;
    const investments = investInput > 0 ? investInput : prevBS.investments;
    const cashFromOperating = pat + depreciation + preliminaryAmortisation - (invDefault - prevBS.inventory) - (recDefault - prevBS.tradeReceivables) - (loansAndAdvances - prevBS.loansAndAdvances) - (otherCurrentAssets - prevBS.otherCurrentAssets) + (credDefault - prevBS.tradeCreditors) + (otherCurrentLiabilities - prevBS.otherCurrentLiabilities);
    const cashFromInvesting = -depResult.cashCapexByYear[yi] + depResult.disposalBookValueByYear[yi] - (investments - prevBS.investments);
    const cashFromFinancing = addCapThisYear - drawingsThisYear + (termLoansFromSchedule - prevBS.termLoansClosing) + (wcBorrowing - prevBS.workingCapitalBorrowings) + (prevBS.unsecuredLoans - prevBS.unsecuredLoans) + (subsidyReserve - prevBS.subsidyReserve) + (otherNonCurrentLiabilities - prevBS.otherNonCurrentLiabilities);
    const computedCash = prevBS.cashAndBank + cashFromOperating + cashFromInvesting + cashFromFinancing;
    const cashOv = getOverride("cashAndBank");
    const cashAndBank = cashOv ?? computedCash;
    if (cashOv !== null) overriddenLines.push("Cash & Bank Balance");
    const manualAdjustment = Number(project.assumptions.manualAdjustmentByYear?.[yi]) || 0;
    const manualAdjustmentNote = project.assumptions.manualAdjustmentNotesByYear?.[yi] || "";
    const totalCurrentLiabilities = workingCapitalBorrowings + tradeCreditors + otherCurrentLiabilities;
    const totalEquityAndLiabilities = totalEquity + termLoansClosing + unsecuredLoans + subsidyReserve + otherNonCurrentLiabilities + totalCurrentLiabilities;
    const totalCurrentAssets = inventory + tradeReceivables + cashAndBank + loansAndAdvances + otherCurrentAssets;
    const totalAssets = netFixedAssets + investments + preliminaryExpensesClosing + totalCurrentAssets + manualAdjustment;
    const difference = totalAssets - totalEquityAndLiabilities;
    const isBalanced = Math.abs(difference) <= BALANCE_TOLERANCE;
    const unbalancedCauses = [];
    if (!isBalanced) {
      if (!prevBS.isBalanced) {
        unbalancedCauses.push(`Prior period (${prevBS.fyLabel}) carried forward a difference of \u20B9${round2(prevBS.difference)}.`);
      }
      if (!isProjectCostBalanced && yi === 0 && !useHistOpening) {
        unbalancedCauses.push("Project Cost and Total Assured Means of Finance do not match.");
      }
      if (overriddenLines.length > 0) {
        unbalancedCauses.push(`Manual override applied to: ${overriddenLines.join(", ")}. Ensure a corresponding offsetting entry.`);
      }
      if (manualAdjustment !== 0) {
        unbalancedCauses.push("A labelled manual adjustment is present on the Balance Sheet.");
      }
      if (unbalancedCauses.length === 0) {
        unbalancedCauses.push("Check Loan Schedule opening balance vs Opening Balance Sheet, or Capital/Reserves roll-forward.");
      }
    }
    const bsYear = {
      financialYear: fy,
      fyLabel: formatFYLabel(fy),
      shareCapital,
      additionalCapitalCumulative,
      reservesAndSurplus,
      totalEquity,
      termLoansClosing,
      unsecuredLoans,
      subsidyReserve,
      otherNonCurrentLiabilities,
      workingCapitalBorrowings,
      tradeCreditors,
      otherCurrentLiabilities,
      totalCurrentLiabilities,
      totalEquityAndLiabilities,
      grossFixedAssets,
      accumulatedDepreciation,
      netFixedAssets,
      investments,
      preliminaryExpensesClosing,
      inventory,
      tradeReceivables,
      cashAndBank,
      loansAndAdvances,
      otherCurrentAssets,
      totalCurrentAssets,
      manualAdjustment,
      manualAdjustmentNote,
      totalAssets,
      difference,
      isBalanced,
      unbalancedCauses,
      overriddenLines
    };
    projectedBS.push(bsYear);
    prevBS = bsYear;
    const dscrRow = computeDSCRRow({
      financialYear: fy,
      pat,
      depreciation,
      interestOnTermLoans: termLoanInterest,
      principalRepayment: termLoanPrincipalByYear[yi] || 0
    });
    dscrSchedule.push(dscrRow);
  }
  const repaymentYears = dscrSchedule.filter((r) => r.totalDebtService > 1e-4);
  const sumCashAccrual = repaymentYears.reduce((s, r) => s + r.cashAccrualAvailable, 0);
  const sumDebtService = repaymentYears.reduce((s, r) => s + r.totalDebtService, 0);
  const averageDSCR = sumDebtService > 0 ? sumCashAccrual / sumDebtService : null;
  const simpleAverageDSCR = repaymentYears.length > 0 ? repaymentYears.reduce((s, r) => s + (r.dscr ?? 0), 0) / repaymentYears.length : null;
  return {
    years,
    fyLabels,
    totalProjectCost,
    totalMeansOfFinance,
    totalAssuredMeansOfFinance,
    anticipatedSubsidyAmount,
    projectCostFinanceDifference,
    isProjectCostBalanced,
    projectCostByCategory,
    financeByType,
    openingBalanceSheet,
    historicalPL,
    historicalBS,
    depreciationSchedule: depResult.schedule,
    loanSchedulesByYear,
    allLoanPeriodRows,
    projectedPL,
    projectedBS,
    dscrSchedule,
    averageDSCR,
    simpleAverageDSCR,
    dscrRepaymentYearsCount: repaymentYears.length,
    dscrFormulaNote: "DSCR = (Profit After Tax + Depreciation + Interest on Term Loans) \xF7 (Principal Repayment + Interest on Term Loans). Average DSCR is calculated over years with positive debt servicing only. Figures are analytical estimates and not bank-approved benchmarks.",
    totalUnitsByYear
  };
}

// lib/document-generation/pdf.ts
import PDFDocument from "pdfkit";
import fs2 from "node:fs";
import path2 from "node:path";

// lib/formatting/themes.ts
var REPORT_THEMES = [
  {
    id: "green",
    label: "Forest Green",
    accent: "#1B4332",
    headerBg: "#111B2B",
    subBg: "#ECF3EF",
    totalBg: "#D9E5DE",
    swatch: "#1B4332"
  },
  {
    id: "blue",
    label: "Royal Blue",
    accent: "#1E3A8A",
    headerBg: "#172554",
    subBg: "#EFF6FF",
    totalBg: "#DBEAFE",
    swatch: "#1E3A8A"
  },
  {
    id: "purple",
    label: "Deep Purple",
    accent: "#5B21B6",
    headerBg: "#2E1065",
    subBg: "#F5F3FF",
    totalBg: "#EDE9FE",
    swatch: "#5B21B6"
  },
  {
    id: "teal",
    label: "Classic Teal",
    accent: "#0F766E",
    headerBg: "#134E4A",
    subBg: "#F0FDFA",
    totalBg: "#CCFBF1",
    swatch: "#0F766E"
  },
  {
    id: "burgundy",
    label: "Burgundy",
    accent: "#7F1D1D",
    headerBg: "#450A0A",
    subBg: "#FEF2F2",
    totalBg: "#FEE2E2",
    swatch: "#7F1D1D"
  },
  {
    id: "slate",
    label: "Charcoal Slate",
    accent: "#334155",
    headerBg: "#0F172A",
    subBg: "#F1F5F9",
    totalBg: "#E2E8F0",
    swatch: "#334155"
  }
];
function resolveReportTheme(id) {
  return REPORT_THEMES.find((t) => t.id === id) || REPORT_THEMES[0];
}
function hexNoHash(hex) {
  return hex.replace(/^#/, "").toUpperCase();
}

// lib/document-generation/pdf.ts
var MUTED = "#526071";
var LINE = "#CBD5E1";
var ALT_BG = "#F4F6F8";
var ERR_COLOR = "#B91C1C";
function resolveFontPaths() {
  const localDir = path2.resolve(process.cwd(), "public", "assets", "fonts");
  const reg = path2.join(localDir, "DejaVuSans.ttf");
  const bold = path2.join(localDir, "DejaVuSans-Bold.ttf");
  const serif = path2.join(localDir, "DejaVuSerif.ttf");
  const serifBold = path2.join(localDir, "DejaVuSerif-Bold.ttf");
  return {
    regular: fs2.existsSync(reg) ? reg : "Helvetica",
    bold: fs2.existsSync(bold) ? bold : "Helvetica-Bold",
    serif: fs2.existsSync(serif) ? serif : "Times-Roman",
    serifBold: fs2.existsSync(serifBold) ? serifBold : "Times-Bold"
  };
}
function generateProjectPDF(project, output, settings, themeId) {
  const theme = resolveReportTheme(themeId);
  const NAVY = theme.headerBg;
  const ACCENT = theme.accent;
  const SUB_BG = theme.subBg;
  const TOTAL_BG = theme.totalBg;
  return new Promise((resolve, reject) => {
    try {
      const fonts = resolveFontPaths();
      const scale = settings.defaultCurrencyScale || "LAKHS";
      const scaleLabel = getScaleLabel(scale);
      const useRupeeSymbol = fonts.regular !== "Helvetica";
      const money = (v) => formatINR(v, {
        scale,
        symbol: useRupeeSymbol ? "\u20B9" : "Rs. ",
        showParensForNegative: true
      });
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 58, bottom: 56, left: 46, right: 46 },
        bufferPages: true,
        info: {
          Title: project.title,
          Author: settings.consultantName || settings.firmName || "ArthaReport",
          Subject: `${project.business.name} \u2014 Bank Loan Project Report`
        }
      });
      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.registerFont("Body", fonts.regular);
      doc.registerFont("BodyBold", fonts.bold);
      doc.registerFont("Serif", fonts.serif);
      doc.registerFont("SerifBold", fonts.serifBold);
      const pageW = doc.page.width;
      const pageH = doc.page.height;
      const contentW = pageW - doc.page.margins.left - doc.page.margins.right;
      const leftX = doc.page.margins.left;
      const bottomLimit = pageH - doc.page.margins.bottom - 10;
      const tocEntries = [];
      const recordTOC = (title) => {
        const range = doc.bufferedPageRange();
        tocEntries.push({ title, page: range.count });
      };
      const ensureSpace = (needed) => {
        if (doc.y + needed > bottomLimit) {
          doc.addPage();
        }
      };
      const drawSectionHeading = (numLabel, title, addToToc = true) => {
        ensureSpace(48);
        if (addToToc) recordTOC(`${numLabel} ${title}`);
        doc.moveDown(0.6);
        doc.font("SerifBold").fontSize(13).fillColor(ACCENT).text(`${numLabel} ${title}`, leftX, doc.y, { width: contentW });
        doc.moveTo(leftX, doc.y + 3).lineTo(leftX + contentW, doc.y + 3).lineWidth(0.9).strokeColor(ACCENT).stroke();
        doc.y += 10;
        doc.font("Body").fontSize(8.5).fillColor(NAVY);
      };
      const drawParagraph = (text) => {
        if (!text || !text.trim()) return;
        const paras = text.split(/\n+/);
        for (const p of paras) {
          if (!p.trim()) continue;
          ensureSpace(22);
          doc.font("Body").fontSize(8.5).fillColor(NAVY).text(p.trim(), leftX, doc.y, { width: contentW, lineGap: 2.5, align: "justify" });
          doc.moveDown(0.4);
        }
      };
      const drawTable = (headers, rows, colWidths, rightAlignFrom = 1) => {
        const rowPadY = 4;
        const rowPadX = 4;
        const fontSize = headers.length > 6 ? 6.9 : 7.5;
        const hasMultiLineHeader = headers.some((h) => h.includes("\n"));
        const renderHeaderRow = () => {
          const y = doc.y;
          const h = hasMultiLineHeader ? 26 : 19;
          doc.rect(leftX, y, contentW, h).fill(NAVY);
          let cx = leftX;
          headers.forEach((hdr, i) => {
            doc.font("BodyBold").fontSize(fontSize).fillColor("#FFFFFF").text(hdr, cx + rowPadX, y + 4, {
              width: colWidths[i] - rowPadX * 2,
              align: i >= rightAlignFrom ? "right" : "left",
              lineBreak: hasMultiLineHeader,
              lineGap: 1
            });
            cx += colWidths[i];
          });
          doc.y = y + h;
        };
        ensureSpace(40);
        renderHeaderRow();
        rows.forEach((row, rIdx) => {
          let maxH = 15;
          row.cells.forEach((cell, i) => {
            const h = doc.font(row.style && row.style !== "normal" ? "BodyBold" : "Body").fontSize(fontSize).heightOfString(cell, { width: colWidths[i] - rowPadX * 2 });
            if (h + rowPadY * 2 > maxH) maxH = h + rowPadY * 2;
          });
          if (doc.y + maxH > bottomLimit) {
            doc.addPage();
            renderHeaderRow();
          }
          const y = doc.y;
          if (row.style === "total") {
            doc.rect(leftX, y, contentW, maxH).fill(TOTAL_BG);
          } else if (row.style === "subtotal") {
            doc.rect(leftX, y, contentW, maxH).fill(SUB_BG);
          } else if (rIdx % 2 === 1) {
            doc.rect(leftX, y, contentW, maxH).fill(ALT_BG);
          }
          let cx = leftX;
          row.cells.forEach((cell, i) => {
            doc.font(row.style && row.style !== "normal" ? "BodyBold" : "Body").fontSize(fontSize).fillColor(row.style === "error" ? ERR_COLOR : NAVY).text(cell, cx + rowPadX, y + rowPadY, {
              width: colWidths[i] - rowPadX * 2,
              align: i >= rightAlignFrom ? "right" : "left"
            });
            cx += colWidths[i];
          });
          doc.moveTo(leftX, y + maxH).lineTo(leftX + contentW, y + maxH).lineWidth(row.style === "total" ? 0.9 : 0.35).strokeColor(row.style === "total" ? NAVY : LINE).stroke();
          doc.y = y + maxH;
        });
        doc.moveDown(0.6);
      };
      doc.rect(leftX, 42, contentW, 4).fill(ACCENT);
      if (settings.logoFilename) {
        const logoPath = safeUploadPath(settings.logoFilename);
        if (logoPath && fs2.existsSync(logoPath)) {
          try {
            doc.image(logoPath, leftX, 64, { fit: [120, 56] });
          } catch {
          }
        }
      }
      doc.font("BodyBold").fontSize(9).fillColor(ACCENT).text((settings.coverSubtitle || "BANK LOAN PROJECT REPORT").toUpperCase(), leftX, 155, {
        width: contentW,
        characterSpacing: 1.4
      });
      doc.font("SerifBold").fontSize(26).fillColor(NAVY).text(project.title, leftX, 182, { width: contentW, lineGap: 4 });
      doc.moveDown(0.8);
      doc.font("Serif").fontSize(15).fillColor(MUTED).text(project.business.name || "Enterprise Name", { width: contentW });
      doc.moveTo(leftX, doc.y + 18).lineTo(leftX + contentW, doc.y + 18).lineWidth(0.75).strokeColor(LINE).stroke();
      const metaY = doc.y + 36;
      const metaRows = [
        ["Constitution", CONSTITUTION_LABELS[project.constitution] || project.constitution],
        ["Sector Category", SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory],
        [
          "Nature of Proposal",
          project.proposalNatures.map((n) => PROPOSAL_NATURE_LABELS[n] || n).join(", ")
        ],
        ["Project Location", project.projectLocation || "Not specified"],
        [
          "Projection Period",
          `${output.fyLabels[0]} to ${output.fyLabels[output.fyLabels.length - 1]} (${project.projectionYears} Financial Years)`
        ],
        ["Currency Scale", scaleLabel],
        ["Total Project Cost", money(output.totalProjectCost)],
        ["Proposed Term Loan", money(output.financeByType.TERM_LOAN || 0)],
        ["Report Status", project.status.replace("_", " ")]
      ];
      let curY = metaY;
      metaRows.forEach(([k, v]) => {
        doc.font("BodyBold").fontSize(8.5).fillColor(MUTED).text(k, leftX, curY, { width: 155 });
        doc.font("Body").fontSize(8.8).fillColor(NAVY).text(v, leftX + 160, curY, { width: contentW - 160 });
        curY += 20;
      });
      const footY = pageH - 170;
      doc.rect(leftX, footY, contentW, 100).fill("#F8FAFC");
      doc.rect(leftX, footY, contentW, 100).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.font("BodyBold").fontSize(7.5).fillColor(ACCENT).text("PREPARED BY", leftX + 14, footY + 12);
      doc.font("BodyBold").fontSize(11).fillColor(NAVY).text(settings.firmName || settings.consultantName || "[Enter Firm / Consultant Name in Settings]", leftX + 14, footY + 26);
      const consultLines = [
        settings.consultantName && settings.firmName ? settings.consultantName : "",
        settings.registrationDetails,
        settings.address,
        [settings.phone, settings.email].filter(Boolean).join("  |  ")
      ].filter(Boolean);
      doc.font("Body").fontSize(8).fillColor(MUTED).text(consultLines.join("\n") || "Complete firm profile in Settings to print consultant contact details.", leftX + 14, footY + 44, {
        width: contentW - 28,
        lineGap: 2
      });
      doc.font("Body").fontSize(7).fillColor(MUTED).text(
        "Notice: Projections are compiled from user-supplied assumptions. This report is not audited, certified, or bank-approved.",
        leftX,
        pageH - 58,
        { width: contentW, align: "center" }
      );
      doc.addPage();
      const tocPageIndex = doc.bufferedPageRange().count - 1;
      doc.font("SerifBold").fontSize(15).fillColor(ACCENT).text("Table of Contents", leftX, 68);
      doc.moveTo(leftX, doc.y + 4).lineTo(leftX + contentW, doc.y + 4).lineWidth(0.9).strokeColor(ACCENT).stroke();
      doc.addPage();
      const activeChapters = [...project.narratives].filter((c) => c.included).sort((a, b) => a.sortOrder - b.sortOrder);
      let secNum = 0;
      const yearCols = output.fyLabels.map((l) => `${l}
(Projected)`);
      const makeYearWidths = (labelW, count) => {
        const rem = contentW - labelW;
        const per = count > 0 ? rem / count : rem;
        return [labelW, ...Array(count).fill(per)];
      };
      for (const ch of activeChapters) {
        secNum++;
        drawSectionHeading(`${secNum}.`, ch.title);
        drawParagraph(ch.content);
        if (ch.customTable && ch.customTable.headers.length > 0) {
          const w = contentW / ch.customTable.headers.length;
          drawTable(
            ch.customTable.headers,
            ch.customTable.rows.map((r) => ({ cells: r })),
            Array(ch.customTable.headers.length).fill(w),
            99
          );
        }
        if (ch.sectionKey === "introduction") {
          drawTable(
            ["Particulars", "Details"],
            [
              { cells: ["Enterprise Name", project.business.name] },
              { cells: ["Trade Name", project.business.tradeName || "\u2014"] },
              { cells: ["Constitution", CONSTITUTION_LABELS[project.constitution] || project.constitution] },
              { cells: ["Category / Activity", `${SECTOR_TEMPLATES[project.businessCategory]?.label} \u2014 ${project.business.natureOfActivity || ""}`] },
              { cells: ["Registered Address", project.business.registeredAddress || "\u2014"] },
              { cells: ["Premises Address", project.business.premisesAddress || "\u2014"] },
              { cells: ["District / State / PIN", [project.business.district, project.business.state, project.business.pinCode].filter(Boolean).join(", ") || "\u2014"] },
              { cells: ["Contact", [project.business.phone, project.business.email].filter(Boolean).join(" / ") || "\u2014"] },
              { cells: ["PAN / GSTIN / Udyam", [project.business.pan, project.business.gstin, project.business.udyamNumber].filter(Boolean).join(" / ") || "\u2014"] }
            ],
            [165, contentW - 165],
            99
          );
        }
        if (ch.sectionKey === "promoter_background" && project.business.promoters.length > 0) {
          const includedPromoters = project.business.promoters.filter((p) => p.includeInReport !== false);
          if (includedPromoters.length > 0) {
            drawTable(
              ["Name & Designation", "Qualifications", "Experience", "Contribution", "Share %"],
              includedPromoters.map((p) => ({
                cells: [
                  `${p.name}
${p.designation}`,
                  [p.educationalQualification, p.professionalQualification].filter(Boolean).join(", ") || "\u2014",
                  p.relevantBusinessExperience || p.workExperience || "\u2014",
                  money(p.capitalContribution || 0),
                  formatPercent(p.ownershipPercentage || 0, 1)
                ]
              })),
              [125, 100, 125, 95, contentW - 445],
              3
            );
          }
        }
        if (ch.sectionKey === "implementation_schedule") {
          const ms = project.technical.implementationMilestones.filter((m) => m.milestone.trim());
          if (ms.length > 0) {
            drawTable(
              ["Milestone", "Target Date", "Status", "Remarks"],
              ms.map((m) => ({
                cells: [m.milestone, m.targetDate || "TBD", m.status.replace("_", " "), m.remarks || "\u2014"]
              })),
              [185, 90, 80, contentW - 355],
              99
            );
          }
        }
        if (ch.sectionKey === "project_cost") {
          const costRows = project.projectCosts.map((c) => ({
            cells: [c.category.replace(/_/g, " "), c.description || c.subCategory, money(c.amount)]
          }));
          costRows.push({ cells: ["Total Project Cost", "", money(output.totalProjectCost)], ...{ style: "total" } });
          drawTable(["Category", "Particulars", `Amount (${scaleLabel})`], costRows, [145, 225, contentW - 370], 2);
        }
        if (ch.sectionKey === "means_of_finance") {
          const finRows = project.financeSources.map((f) => ({
            cells: [
              f.sourceType.replace(/_/g, " "),
              `${f.description || "\u2014"}${f.sourceType === "SUBSIDY" ? ` (${f.status})` : ""}`,
              money(f.amount)
            ]
          }));
          finRows.push({ cells: ["Total Assured Means of Finance", "Excludes anticipated subsidy", money(output.totalAssuredMeansOfFinance)], ...{ style: "total" } });
          if (Math.abs(output.projectCostFinanceDifference) > 1) {
            finRows.push({
              cells: ["Difference (Cost \u2212 Assured Finance)", "Requires balancing", money(output.projectCostFinanceDifference)],
              ...{ style: "error" }
            });
          }
          drawTable(["Source", "Details", `Amount (${scaleLabel})`], finRows, [160, 210, contentW - 370], 2);
        }
        if (ch.sectionKey === "financial_performance" && (output.historicalPL.length > 0 || output.historicalBS.length > 0)) {
          if (output.historicalPL.length > 0) {
            const hLabels = output.historicalPL.map((h) => `${h.fyLabel}
(${h.status === "PROVISIONAL" ? "Provisional" : "Actual"})`);
            doc.font("BodyBold").fontSize(9).fillColor(NAVY).text(`Historical Profit & Loss Account (${scaleLabel})`, leftX, doc.y);
            doc.moveDown(0.25);
            drawTable(
              ["Particulars", ...hLabels],
              [
                { cells: ["Total Revenue", ...output.historicalPL.map((h) => money(h.data.totalRevenue))] },
                { cells: ["Direct Costs / COGS", ...output.historicalPL.map((h) => money(h.data.totalDirectCost))] },
                { cells: ["Gross Profit", ...output.historicalPL.map((h) => money(h.data.grossProfit))], style: "subtotal" },
                { cells: ["Operating Expenses", ...output.historicalPL.map((h) => money(h.data.totalOperatingExpenses))] },
                { cells: ["EBITDA", ...output.historicalPL.map((h) => money(h.data.ebitda))], style: "subtotal" },
                { cells: ["Depreciation", ...output.historicalPL.map((h) => money(h.data.depreciation))] },
                { cells: ["Interest", ...output.historicalPL.map((h) => money(h.data.interest))] },
                { cells: ["Profit Before Tax (PBT)", ...output.historicalPL.map((h) => money(h.data.pbt))] },
                { cells: ["Income Tax", ...output.historicalPL.map((h) => money(h.data.incomeTax))] },
                { cells: ["Profit After Tax (PAT)", ...output.historicalPL.map((h) => money(h.data.pat))], style: "total" }
              ],
              makeYearWidths(190, hLabels.length),
              1
            );
          }
          if (output.historicalBS.length > 0) {
            const hLabels = output.historicalBS.map((h) => `${h.fyLabel}
(${h.status === "PROVISIONAL" ? "Provisional" : "Actual"})`);
            ensureSpace(100);
            doc.font("BodyBold").fontSize(9).fillColor(NAVY).text(`Historical Balance Sheet (${scaleLabel})`, leftX, doc.y);
            doc.moveDown(0.25);
            drawTable(
              ["Particulars", ...hLabels],
              [
                { cells: ["Total Equity", ...output.historicalBS.map((h) => money(h.data.totalEquity))] },
                { cells: ["Non-Current Liabilities", ...output.historicalBS.map((h) => money(h.data.totalNonCurrentLiabilities))] },
                { cells: ["Current Liabilities", ...output.historicalBS.map((h) => money(h.data.totalCurrentLiabilities))] },
                { cells: ["Total Equity & Liabilities", ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities))], style: "total" },
                { cells: ["Non-Current Assets", ...output.historicalBS.map((h) => money(h.data.totalNonCurrentAssets))] },
                { cells: ["Current Assets", ...output.historicalBS.map((h) => money(h.data.totalCurrentAssets))] },
                { cells: ["Total Assets", ...output.historicalBS.map((h) => money(h.data.totalAssets))], style: "total" },
                {
                  cells: ["Balance Check (A \u2212 E&L)", ...output.historicalBS.map((h) => money(h.data.difference))],
                  style: output.historicalBS.some((h) => Math.abs(h.data.difference) > 1) ? "error" : "subtotal"
                }
              ],
              makeYearWidths(190, hLabels.length),
              1
            );
          }
        }
        if (ch.sectionKey === "financial_projections") {
          doc.font("BodyBold").fontSize(9).fillColor(NAVY).text(`Projected Profit & Loss Account (${scaleLabel})`, leftX, doc.y);
          doc.moveDown(0.3);
          const pl = output.projectedPL;
          drawTable(
            ["Particulars", ...yearCols],
            [
              { cells: ["Revenue from Operations", ...pl.map((y) => money(y.revenueFromOperations))] },
              { cells: ["Other Income", ...pl.map((y) => money(y.otherIncome))] },
              { cells: ["Total Income", ...pl.map((y) => money(y.totalIncome))], style: "subtotal" },
              { cells: ["Direct Costs / Purchases", ...pl.map((y) => money(y.directCosts))] },
              { cells: ["Gross Profit", ...pl.map((y) => money(y.grossProfit))], style: "subtotal" },
              { cells: ["Employee Expenses", ...pl.map((y) => money(y.employeeExpenses))] },
              { cells: ["Other Operating Expenses", ...pl.map((y) => money(y.otherOperatingExpenses))] },
              { cells: ["EBITDA", ...pl.map((y) => money(y.ebitda))], style: "subtotal" },
              { cells: ["Depreciation", ...pl.map((y) => money(y.depreciation))] },
              { cells: ["Pre-op Amortisation", ...pl.map((y) => money(y.preliminaryAmortisation))] },
              { cells: ["EBIT", ...pl.map((y) => money(y.ebit))] },
              { cells: ["Finance Costs (TL + WC)", ...pl.map((y) => money(y.totalFinanceCosts))] },
              { cells: ["Profit Before Tax (PBT)", ...pl.map((y) => money(y.pbt))] },
              { cells: ["Income Tax (Estimated)", ...pl.map((y) => money(y.incomeTax))] },
              { cells: ["Profit After Tax (PAT)", ...pl.map((y) => money(y.pat))], style: "total" }
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
          ensureSpace(120);
          doc.font("BodyBold").fontSize(9).fillColor(NAVY).text(`Projected Balance Sheet (${scaleLabel})`, leftX, doc.y);
          doc.moveDown(0.3);
          const bs = output.projectedBS;
          drawTable(
            ["Equity & Liabilities", ...yearCols],
            [
              { cells: ["Share / Proprietor Capital", ...bs.map((y) => money(y.shareCapital + y.additionalCapitalCumulative))] },
              { cells: ["Reserves & Surplus", ...bs.map((y) => money(y.reservesAndSurplus))] },
              { cells: ["Total Equity", ...bs.map((y) => money(y.totalEquity))], style: "subtotal" },
              { cells: ["Term Loans", ...bs.map((y) => money(y.termLoansClosing))] },
              { cells: ["Unsecured Loans & Subsidy", ...bs.map((y) => money(y.unsecuredLoans + y.subsidyReserve))] },
              { cells: ["Other Non-Current Liab.", ...bs.map((y) => money(y.otherNonCurrentLiabilities))] },
              { cells: ["Working Capital Borrowings", ...bs.map((y) => money(y.workingCapitalBorrowings))] },
              { cells: ["Trade Creditors", ...bs.map((y) => money(y.tradeCreditors))] },
              { cells: ["Other Current Liabilities", ...bs.map((y) => money(y.otherCurrentLiabilities))] },
              { cells: ["Total Equity & Liabilities", ...bs.map((y) => money(y.totalEquityAndLiabilities))], style: "total" }
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
          drawTable(
            ["Assets", ...yearCols],
            [
              { cells: ["Gross Fixed Assets", ...bs.map((y) => money(y.grossFixedAssets))] },
              { cells: ["Less: Accum. Depreciation", ...bs.map((y) => money(y.accumulatedDepreciation))] },
              { cells: ["Net Fixed Assets", ...bs.map((y) => money(y.netFixedAssets))], style: "subtotal" },
              { cells: ["Investments", ...bs.map((y) => money(y.investments))] },
              { cells: ["Unamortised Pre-op Exp.", ...bs.map((y) => money(y.preliminaryExpensesClosing))] },
              { cells: ["Inventory", ...bs.map((y) => money(y.inventory))] },
              { cells: ["Trade Receivables", ...bs.map((y) => money(y.tradeReceivables))] },
              { cells: ["Cash & Bank Balances", ...bs.map((y) => money(y.cashAndBank))] },
              { cells: ["Loans, Adv. & Other CA", ...bs.map((y) => money(y.loansAndAdvances + y.otherCurrentAssets))] },
              { cells: ["Total Assets", ...bs.map((y) => money(y.totalAssets))], style: "total" },
              {
                cells: ["Balance Check (A \u2212 E&L)", ...bs.map((y) => money(y.difference))],
                style: bs.some((y) => !y.isBalanced) ? "error" : "subtotal"
              }
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
        }
        if (ch.sectionKey === "machinery_equipment" && output.depreciationSchedule.length > 0) {
          const dep = output.depreciationSchedule;
          drawTable(
            ["Depreciation Summary", ...yearCols],
            [
              { cells: ["Opening Gross Block", ...dep.map((d) => money(d.openingGrossBlock))] },
              { cells: ["Additions", ...dep.map((d) => money(d.additions))] },
              { cells: ["Disposals", ...dep.map((d) => money(d.disposals))] },
              { cells: ["Closing Gross Block", ...dep.map((d) => money(d.closingGrossBlock))], style: "subtotal" },
              { cells: ["Depreciation for Year", ...dep.map((d) => money(d.totalDepreciation))] },
              { cells: ["Closing Accum. Dep.", ...dep.map((d) => money(d.closingAccumulatedDep))] },
              { cells: ["Closing Net Block", ...dep.map((d) => money(d.closingNetBlock))], style: "total" }
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
        }
        if (ch.sectionKey === "loan_repayment" && output.loanSchedulesByYear.length > 0) {
          const groupedByLoan = /* @__PURE__ */ new Map();
          for (const row of output.loanSchedulesByYear) {
            const arr = groupedByLoan.get(row.loanId) || [];
            arr.push(row);
            groupedByLoan.set(row.loanId, arr);
          }
          for (const [, rows] of groupedByLoan.entries()) {
            doc.font("BodyBold").fontSize(8.5).fillColor(NAVY).text(rows[0].loanName, leftX, doc.y);
            doc.moveDown(0.2);
            drawTable(
              ["FY", "Opening Bal.", "Disbursement", "Interest", "Principal", "Total Service", "Closing Bal."],
              rows.map((r) => ({
                cells: [
                  r.fyLabel,
                  money(r.openingBalance),
                  money(r.disbursement),
                  money(r.interest),
                  money(r.principal),
                  money(r.totalDebtService),
                  money(r.closingBalance)
                ]
              })),
              [70, 74, 72, 70, 70, 74, contentW - 430],
              1
            );
          }
        }
        if (ch.sectionKey === "dscr_analysis") {
          const dRows = output.dscrSchedule;
          drawTable(
            ["Particulars", ...yearCols],
            [
              { cells: ["Profit After Tax (PAT)", ...dRows.map((d) => money(d.pat))] },
              { cells: ["Add: Depreciation", ...dRows.map((d) => money(d.depreciation))] },
              { cells: ["Add: Term Loan Interest", ...dRows.map((d) => money(d.interestOnTermLoans))] },
              { cells: ["Cash Accrual Available (A)", ...dRows.map((d) => money(d.cashAccrualAvailable))], style: "subtotal" },
              { cells: ["Principal Repayment", ...dRows.map((d) => money(d.principalRepayment))] },
              { cells: ["Interest on Term Loans", ...dRows.map((d) => money(d.interestOnTermLoans))] },
              { cells: ["Total Debt Service (B)", ...dRows.map((d) => money(d.totalDebtService))], style: "subtotal" },
              { cells: ["Annual DSCR (A \xF7 B)", ...dRows.map((d) => formatDSCR(d.dscr))], style: "total" }
            ],
            makeYearWidths(155, yearCols.length),
            1
          );
          drawParagraph(
            `Average DSCR (${output.dscrRepaymentYearsCount} repayment year(s)): ${formatDSCR(output.averageDSCR)}. ${output.dscrFormulaNote}`
          );
        }
      }
      ensureSpace(120);
      doc.moveDown(1);
      doc.rect(leftX, doc.y, contentW, 56).fill("#F8FAFC");
      doc.rect(leftX, doc.y, contentW, 56).lineWidth(0.5).strokeColor(LINE).stroke();
      const dTop = doc.y;
      doc.font("BodyBold").fontSize(8).fillColor(NAVY).text("Disclaimer & Basis of Preparation", leftX + 10, dTop + 8);
      doc.font("Body").fontSize(7.2).fillColor(MUTED).text(settings.disclaimerText || "", leftX + 10, dTop + 20, { width: contentW - 20, lineGap: 1.5 });
      doc.y = dTop + 74;
      doc.font("Body").fontSize(8.5).fillColor(NAVY).text("For " + (settings.firmName || settings.consultantName || "Preparing Professional"), leftX, doc.y);
      doc.moveDown(2.2);
      doc.font("BodyBold").fontSize(8.5).fillColor(NAVY).text("Signature: __________________________", leftX, doc.y);
      if (settings.consultantName) {
        doc.font("Body").fontSize(8).fillColor(MUTED).text(settings.consultantName, leftX, doc.y + 4);
      }
      const totalPages = doc.bufferedPageRange().count;
      doc.switchToPage(tocPageIndex);
      let tocY = 104;
      tocEntries.forEach((entry) => {
        if (tocY > pageH - 80) return;
        doc.font("Body").fontSize(8.8).fillColor(NAVY).text(entry.title, leftX, tocY, { width: contentW - 50, lineBreak: false });
        doc.font("BodyBold").fontSize(8.8).fillColor(MUTED).text(String(entry.page), leftX + contentW - 45, tocY, { width: 45, align: "right", lineBreak: false });
        tocY += 16;
      });
      for (let i = 1; i < totalPages; i++) {
        doc.switchToPage(i);
        doc.font("Body").fontSize(7).fillColor(MUTED).text(`${project.business.name}  \u2014  ${project.title}`, leftX, 28, { width: contentW - 100, lineBreak: false });
        doc.font("Body").fontSize(7).fillColor(MUTED).text(scaleLabel, leftX + contentW - 100, 28, { width: 100, align: "right", lineBreak: false });
        doc.moveTo(leftX, 40).lineTo(leftX + contentW, 40).lineWidth(0.4).strokeColor(LINE).stroke();
        doc.moveTo(leftX, pageH - 42).lineTo(leftX + contentW, pageH - 42).lineWidth(0.4).strokeColor(LINE).stroke();
        doc.font("Body").fontSize(7).fillColor(MUTED).text(settings.footerText || settings.firmName || "Project Report", leftX, pageH - 35, { width: contentW - 90, lineBreak: false });
        doc.font("Body").fontSize(7).fillColor(MUTED).text(`Page ${i + 1} of ${totalPages}`, leftX + contentW - 90, pageH - 35, { width: 90, align: "right", lineBreak: false });
      }
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// lib/document-generation/excel.ts
import ExcelJS from "exceljs";
var INPUT_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
var HDR_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF111B2B" } };
var SUB_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEBF2EE" } };
var TOTAL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD9E5DE" } };
var TITLE_ARGB = "FF1B4332";
var THIN_BORDER = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } }
};
var INR_FMT = "\u20B9#,##,##0.00";
var PCT_FMT = "0.00%";
var DSCR_FMT = '0.00"x"';
function colLetter(idx1Based) {
  let n = idx1Based;
  let out = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}
function styleHeaderRow(row, colCount) {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.fill = HDR_FILL;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "right", wrapText: true };
    cell.border = THIN_BORDER;
  }
}
function applyRowStyle(row, colCount, kind, numFmt = INR_FMT) {
  row.height = 19;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.border = THIN_BORDER;
    if (kind === "total") {
      cell.fill = TOTAL_FILL;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111B2B" } };
    } else if (kind === "subtotal") {
      cell.fill = SUB_FILL;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111B2B" } };
    } else if (kind === "input" && c > 1) {
      cell.fill = INPUT_FILL;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF1D4ED8" } };
    } else {
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF111B2B" } };
    }
    if (c > 1 && numFmt) cell.numFmt = numFmt;
    cell.alignment = { vertical: "middle", horizontal: c === 1 ? "left" : "right" };
  }
}
function setupPrint(ws, landscape = true) {
  ws.pageSetup = {
    paperSize: 9,
    // A4
    orientation: landscape ? "landscape" : "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0
  };
  ws.views = [{ state: "frozen", ySplit: 3, xSplit: 1 }];
}
function addSheetTitle(ws, title, subtitle, spanCols) {
  ws.mergeCells(1, 1, 1, spanCols);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { name: "Calibri", size: 13, bold: true, color: { argb: TITLE_ARGB } };
  ws.mergeCells(2, 1, 2, spanCols);
  const s = ws.getCell(2, 1);
  s.value = subtitle;
  s.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF64748B" } };
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 16;
}
async function generateProjectExcel(project, output, settings, themeId) {
  const theme = resolveReportTheme(themeId);
  HDR_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${hexNoHash(theme.headerBg)}` } };
  SUB_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${hexNoHash(theme.subBg)}` } };
  TOTAL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: `FF${hexNoHash(theme.totalBg)}` } };
  TITLE_ARGB = `FF${hexNoHash(theme.accent)}`;
  const wb = new ExcelJS.Workbook();
  wb.creator = settings.consultantName || settings.firmName || "ArthaReport";
  wb.created = /* @__PURE__ */ new Date();
  const n = output.years.length;
  const fyHeaders = output.fyLabels.map((l) => `${l} (Proj.)`);
  const wsInfo = wb.addWorksheet("Project Information");
  addSheetTitle(wsInfo, project.title, "Indian Business Project Report \u2014 Amounts stored in Exact INR", 2);
  wsInfo.columns = [{ width: 32 }, { width: 58 }];
  const infoPairs = [
    ["Enterprise Name", project.business.name],
    ["Trade Name", project.business.tradeName || ""],
    ["Constitution", CONSTITUTION_LABELS[project.constitution] || project.constitution],
    ["Business Category", SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory],
    ["Nature of Proposal", project.proposalNatures.map((p) => PROPOSAL_NATURE_LABELS[p] || p).join(", ")],
    ["Project Location", project.projectLocation],
    ["Registered Address", project.business.registeredAddress],
    ["PAN", project.business.pan],
    ["GSTIN", project.business.gstin],
    ["Udyam Registration", project.business.udyamNumber],
    ["First Projection FY", fyHeaders[0]],
    ["Projection Years", n],
    ["Report Status", project.status],
    ["Consultant / Firm", settings.firmName || settings.consultantName],
    ["Basis & Disclaimer", settings.disclaimerText]
  ];
  const rHdr = wsInfo.addRow(["Field", "Value"]);
  styleHeaderRow(rHdr, 2);
  infoPairs.forEach(([k, v]) => {
    const r = wsInfo.addRow([k, v]);
    applyRowStyle(r, 2, "normal", "");
    r.getCell(2).alignment = { horizontal: "left", vertical: "middle", wrapText: true };
  });
  setupPrint(wsInfo, false);
  const wsProm = wb.addWorksheet("Promoter Details");
  addSheetTitle(wsProm, "Promoter / Partner / Director Details", project.business.name, 7);
  wsProm.columns = [
    { width: 24 },
    { width: 18 },
    { width: 22 },
    { width: 24 },
    { width: 16 },
    { width: 18 },
    { width: 12 }
  ];
  styleHeaderRow(wsProm.addRow(["Name", "Designation", "Qualifications", "Experience", "Net Worth (\u20B9)", "Contribution (\u20B9)", "Share %"]), 7);
  project.business.promoters.forEach((p) => {
    const r = wsProm.addRow([
      p.name,
      p.designation,
      [p.educationalQualification, p.professionalQualification].filter(Boolean).join(", "),
      p.relevantBusinessExperience || p.workExperience,
      p.netWorth || 0,
      p.capitalContribution || 0,
      (p.ownershipPercentage || 0) / 100
    ]);
    applyRowStyle(r, 7, "input", INR_FMT);
    r.getCell(7).numFmt = PCT_FMT;
    r.getCell(2).alignment = { horizontal: "left" };
    r.getCell(3).alignment = { horizontal: "left" };
    r.getCell(4).alignment = { horizontal: "left" };
  });
  setupPrint(wsProm, true);
  const wsCost = wb.addWorksheet("Project Cost");
  addSheetTitle(wsCost, "Project Cost Estimate", "All figures in Exact INR (Yellow = Input cells, Tinted = Formula totals)", 4);
  wsCost.columns = [{ width: 26 }, { width: 20 }, { width: 34 }, { width: 20 }];
  styleHeaderRow(wsCost.addRow(["Category", "Sub-Category", "Description", "Amount (\u20B9)"]), 4);
  const costStart = 4;
  project.projectCosts.forEach((c) => {
    const r = wsCost.addRow([c.category.replace(/_/g, " "), c.subCategory, c.description, c.amount]);
    applyRowStyle(r, 4, "input", INR_FMT);
    r.getCell(2).alignment = { horizontal: "left" };
    r.getCell(3).alignment = { horizontal: "left" };
  });
  const costEnd = Math.max(costStart, 3 + project.projectCosts.length);
  const totalCostRow = wsCost.addRow([
    "Total Project Cost",
    "",
    "",
    project.projectCosts.length > 0 ? { formula: `SUM(D${costStart}:D${costEnd})`, result: output.totalProjectCost } : 0
  ]);
  applyRowStyle(totalCostRow, 4, "total", INR_FMT);
  const totalCostRef = `'Project Cost'!D${totalCostRow.number}`;
  setupPrint(wsCost, false);
  const wsFin = wb.addWorksheet("Means of Finance");
  addSheetTitle(wsFin, "Means of Finance", "Anticipated subsidies are excluded from assured sources", 4);
  wsFin.columns = [{ width: 28 }, { width: 32 }, { width: 16 }, { width: 20 }];
  styleHeaderRow(wsFin.addRow(["Source Type", "Description", "Status", "Amount (\u20B9)"]), 4);
  const finStart = 4;
  project.financeSources.forEach((f) => {
    const r = wsFin.addRow([f.sourceType.replace(/_/g, " "), f.description, f.status, f.amount]);
    applyRowStyle(r, 4, "input", INR_FMT);
    r.getCell(2).alignment = { horizontal: "left" };
    r.getCell(3).alignment = { horizontal: "center" };
  });
  const finEnd = Math.max(finStart, 3 + project.financeSources.length);
  const totalFinRow = wsFin.addRow([
    "Total Means of Finance (All)",
    "",
    "",
    project.financeSources.length > 0 ? { formula: `SUM(D${finStart}:D${finEnd})`, result: output.totalMeansOfFinance } : 0
  ]);
  applyRowStyle(totalFinRow, 4, "subtotal", INR_FMT);
  const assuredRow = wsFin.addRow([
    "Total Assured Means of Finance",
    "Excludes ANTICIPATED subsidy",
    "",
    project.financeSources.length > 0 ? {
      formula: `SUMIFS(D${finStart}:D${finEnd},A${finStart}:A${finEnd},"<>SUBSIDY")+SUMIFS(D${finStart}:D${finEnd},A${finStart}:A${finEnd},"SUBSIDY",C${finStart}:C${finEnd},"<>ANTICIPATED")`,
      result: output.totalAssuredMeansOfFinance
    } : 0
  ]);
  applyRowStyle(assuredRow, 4, "total", INR_FMT);
  const diffRow = wsFin.addRow([
    "Difference (Project Cost \u2212 Assured Finance)",
    "",
    "",
    { formula: `${totalCostRef}-D${assuredRow.number}`, result: output.projectCostFinanceDifference }
  ]);
  applyRowStyle(diffRow, 4, "subtotal", INR_FMT);
  setupPrint(wsFin, false);
  const wsHPL = wb.addWorksheet("Historical P&L");
  addSheetTitle(wsHPL, "Historical Profit & Loss Account", "Actual and Provisional historical statements (INR)", Math.max(2, 1 + output.historicalPL.length));
  wsHPL.columns = [{ width: 32 }, ...output.historicalPL.map(() => ({ width: 20 }))];
  styleHeaderRow(wsHPL.addRow(["Particulars", ...output.historicalPL.map((h) => `${h.fyLabel} (${h.status})`)]), Math.max(2, 1 + output.historicalPL.length));
  if (output.historicalPL.length > 0) {
    const hRows = [
      ["Total Revenue", output.historicalPL.map((h) => h.data.totalRevenue), "normal"],
      ["Other Income", output.historicalPL.map((h) => h.data.otherIncome), "normal"],
      ["Direct Costs / COGS", output.historicalPL.map((h) => h.data.totalDirectCost), "normal"],
      ["Gross Profit", output.historicalPL.map((h) => h.data.grossProfit), "subtotal"],
      ["Operating Expenses", output.historicalPL.map((h) => h.data.totalOperatingExpenses), "normal"],
      ["EBITDA", output.historicalPL.map((h) => h.data.ebitda), "subtotal"],
      ["Depreciation", output.historicalPL.map((h) => h.data.depreciation), "normal"],
      ["EBIT", output.historicalPL.map((h) => h.data.ebit), "normal"],
      ["Interest", output.historicalPL.map((h) => h.data.interest), "normal"],
      ["Profit Before Tax (PBT)", output.historicalPL.map((h) => h.data.pbt), "subtotal"],
      ["Income Tax", output.historicalPL.map((h) => h.data.incomeTax), "normal"],
      ["Profit After Tax (PAT)", output.historicalPL.map((h) => h.data.pat), "total"]
    ];
    hRows.forEach(([lbl, vals, kind]) => applyRowStyle(wsHPL.addRow([lbl, ...vals]), 1 + vals.length, kind));
  } else {
    wsHPL.addRow(["No historical statements entered (New Business or blank)."]);
  }
  setupPrint(wsHPL);
  const wsHBS = wb.addWorksheet("Historical Balance Sheet");
  addSheetTitle(wsHBS, "Historical Balance Sheet", "Actual and Provisional historical balances (INR)", Math.max(2, 1 + output.historicalBS.length));
  wsHBS.columns = [{ width: 32 }, ...output.historicalBS.map(() => ({ width: 20 }))];
  styleHeaderRow(wsHBS.addRow(["Particulars", ...output.historicalBS.map((h) => `${h.fyLabel} (${h.status})`)]), Math.max(2, 1 + output.historicalBS.length));
  if (output.historicalBS.length > 0) {
    const hRows = [
      ["Capital", output.historicalBS.map((h) => h.data.capital), "normal"],
      ["Reserves & Surplus", output.historicalBS.map((h) => h.data.reservesAndSurplus), "normal"],
      ["Long-Term Borrowings", output.historicalBS.map((h) => h.data.longTermBorrowings), "normal"],
      ["Short-Term Borrowings", output.historicalBS.map((h) => h.data.shortTermBorrowings), "normal"],
      ["Trade Payables", output.historicalBS.map((h) => h.data.tradePayables), "normal"],
      ["Total Equity & Liabilities", output.historicalBS.map((h) => h.data.totalEquityAndLiabilities), "total"],
      ["Net Fixed Assets", output.historicalBS.map((h) => h.data.netFixedAssets), "normal"],
      ["Inventory", output.historicalBS.map((h) => h.data.inventory), "normal"],
      ["Trade Receivables", output.historicalBS.map((h) => h.data.tradeReceivables), "normal"],
      ["Cash & Bank", output.historicalBS.map((h) => h.data.cashAndBank), "normal"],
      ["Total Assets", output.historicalBS.map((h) => h.data.totalAssets), "total"],
      ["Difference (Assets \u2212 E&L)", output.historicalBS.map((h) => h.data.difference), "subtotal"]
    ];
    hRows.forEach(([lbl, vals, kind]) => applyRowStyle(wsHBS.addRow([lbl, ...vals]), 1 + vals.length, kind));
  } else {
    wsHBS.addRow(["No historical Balance Sheet entered."]);
  }
  setupPrint(wsHBS);
  const wsAssump = wb.addWorksheet("Assumptions");
  addSheetTitle(wsAssump, "Financial Assumptions & Conventions", "Yellow cells represent key inputs. Formulas follow Indian April\u2013March FYs.", 1 + n);
  wsAssump.columns = [{ width: 34 }, ...fyHeaders.map(() => ({ width: 17 }))];
  styleHeaderRow(wsAssump.addRow(["Assumption", ...fyHeaders]), 1 + n);
  applyRowStyle(wsAssump.addRow(["Revenue Method", project.assumptions.revenueMethod]), 1 + n, "input", "");
  applyRowStyle(wsAssump.addRow(["Base-Year Revenue (\u20B9)", project.assumptions.baseYearRevenue]), 1 + n, "input", INR_FMT);
  applyRowStyle(wsAssump.addRow(["Revenue Growth (%)", ...project.assumptions.revenueGrowthByYear.map((v) => (v || 0) / 100)]), 1 + n, "input", PCT_FMT);
  applyRowStyle(wsAssump.addRow(["Effective Income Tax Rate (%)", ...project.assumptions.taxRatePctByYear.map((v) => (v || 0) / 100)]), 1 + n, "input", PCT_FMT);
  applyRowStyle(wsAssump.addRow(["Inventory Holding Days", project.assumptions.workingCapital.inventoryDays]), 1 + n, "input", "0");
  applyRowStyle(wsAssump.addRow(["Debtor Days", project.assumptions.workingCapital.debtorDays]), 1 + n, "input", "0");
  applyRowStyle(wsAssump.addRow(["Creditor Days", project.assumptions.workingCapital.creditorDays]), 1 + n, "input", "0");
  applyRowStyle(wsAssump.addRow(["Working Capital Limit (\u20B9)", project.assumptions.workingCapital.workingCapitalLoanLimit]), 1 + n, "input", INR_FMT);
  applyRowStyle(wsAssump.addRow(["WC Interest Rate (%)", project.assumptions.workingCapital.workingCapitalInterestPct / 100]), 1 + n, "input", PCT_FMT);
  wsAssump.addRow([]);
  const convHdr = wsAssump.addRow(["Formula Convention", "Definition"]);
  convHdr.font = { bold: true };
  wsAssump.addRow(["DSCR", "(PAT + Depreciation + Term Loan Interest) / (Principal Repayment + Term Loan Interest)"]);
  wsAssump.addRow(["Working Capital", "Inventory = Direct Costs \xD7 Days/365; Receivables = Revenue \xD7 Days/365; Creditors = Direct Costs \xD7 Days/365"]);
  wsAssump.addRow(["Depreciation", "Accounting SLM/WDV per asset schedule; separate from Income Tax Act depreciation."]);
  setupPrint(wsAssump);
  const wsDep = wb.addWorksheet("Depreciation Schedule");
  addSheetTitle(wsDep, "Fixed Assets & Depreciation Schedule", "All amounts in Exact INR (Projected years)", 1 + n);
  wsDep.columns = [{ width: 30 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsDep.addRow(["Particulars", ...fyHeaders]), 1 + n);
  const ds = output.depreciationSchedule;
  const rOpenG = wsDep.addRow(["Opening Gross Block", ...ds.map((d) => d.openingGrossBlock)]);
  applyRowStyle(rOpenG, 1 + n, "normal");
  const rAdd = wsDep.addRow(["Additions", ...ds.map((d) => d.additions)]);
  applyRowStyle(rAdd, 1 + n, "input");
  const rDisp = wsDep.addRow(["Disposals", ...ds.map((d) => d.disposals)]);
  applyRowStyle(rDisp, 1 + n, "input");
  const rCloseG = wsDep.addRow([
    "Closing Gross Block",
    ...ds.map((d, i) => {
      const col = colLetter(i + 2);
      return { formula: `${col}${rOpenG.number}+${col}${rAdd.number}-${col}${rDisp.number}`, result: d.closingGrossBlock };
    })
  ]);
  applyRowStyle(rCloseG, 1 + n, "subtotal");
  const rDepYr = wsDep.addRow(["Depreciation for Year", ...ds.map((d) => d.totalDepreciation)]);
  applyRowStyle(rDepYr, 1 + n, "input");
  const rAccum = wsDep.addRow(["Closing Accumulated Depreciation", ...ds.map((d) => d.closingAccumulatedDep)]);
  applyRowStyle(rAccum, 1 + n, "normal");
  const rNet = wsDep.addRow([
    "Closing Net Block",
    ...ds.map((d, i) => {
      const col = colLetter(i + 2);
      return { formula: `${col}${rCloseG.number}-${col}${rAccum.number}`, result: d.closingNetBlock };
    })
  ]);
  applyRowStyle(rNet, 1 + n, "total");
  setupPrint(wsDep);
  const wsLoan = wb.addWorksheet("Loan Repayment Schedule");
  addSheetTitle(wsLoan, "Term Loan Repayment Schedule", "Interest accrued only from disbursement date onward (INR)", 7);
  wsLoan.columns = [
    { width: 26 },
    { width: 14 },
    { width: 17 },
    { width: 17 },
    { width: 17 },
    { width: 17 },
    { width: 18 }
  ];
  styleHeaderRow(wsLoan.addRow(["Loan Facility", "FY", "Opening Bal.", "Interest", "Principal", "Total Service", "Closing Bal."]), 7);
  output.loanSchedulesByYear.forEach((row) => {
    const r = wsLoan.addRow([
      row.loanName,
      row.fyLabel,
      row.openingBalance,
      row.interest,
      row.principal,
      null,
      null
    ]);
    r.getCell(6).value = { formula: `D${r.number}+E${r.number}`, result: row.totalDebtService };
    r.getCell(7).value = { formula: `C${r.number}+${row.disbursement}-E${r.number}`, result: row.closingBalance };
    applyRowStyle(r, 7, "normal", INR_FMT);
    r.getCell(2).alignment = { horizontal: "center" };
  });
  setupPrint(wsLoan);
  const wsPL = wb.addWorksheet("Projected P&L");
  addSheetTitle(wsPL, "Projected Profit & Loss Account", "Linked live formulas reconciling with ArthaReport calculation engine (INR)", 1 + n);
  wsPL.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsPL.addRow(["Particulars", ...fyHeaders]), 1 + n);
  const pl = output.projectedPL;
  const plRev = wsPL.addRow(["Revenue from Operations", ...pl.map((y) => y.revenueFromOperations)]);
  applyRowStyle(plRev, 1 + n, "input");
  const plOther = wsPL.addRow(["Other Income", ...pl.map((y) => y.otherIncome)]);
  applyRowStyle(plOther, 1 + n, "input");
  const plTotInc = wsPL.addRow([
    "Total Income",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plRev.number}+${c}${plOther.number}`, result: y.totalIncome };
    })
  ]);
  applyRowStyle(plTotInc, 1 + n, "subtotal");
  const plDir = wsPL.addRow(["Cost of Materials / Direct Costs", ...pl.map((y) => y.directCosts)]);
  applyRowStyle(plDir, 1 + n, "input");
  const plGP = wsPL.addRow([
    "Gross Profit",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plRev.number}-${c}${plDir.number}`, result: y.grossProfit };
    })
  ]);
  applyRowStyle(plGP, 1 + n, "subtotal");
  const plEmp = wsPL.addRow(["Employee Expenses", ...pl.map((y) => y.employeeExpenses)]);
  applyRowStyle(plEmp, 1 + n, "input");
  const plOpEx = wsPL.addRow(["Other Operating Expenses", ...pl.map((y) => y.otherOperatingExpenses)]);
  applyRowStyle(plOpEx, 1 + n, "input");
  const plEBITDA = wsPL.addRow([
    "EBITDA",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plGP.number}+${c}${plOther.number}-${c}${plEmp.number}-${c}${plOpEx.number}`, result: y.ebitda };
    })
  ]);
  applyRowStyle(plEBITDA, 1 + n, "subtotal");
  const plDep = wsPL.addRow([
    "Depreciation",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `'Depreciation Schedule'!${c}${rDepYr.number}`, result: y.depreciation };
    })
  ]);
  applyRowStyle(plDep, 1 + n, "normal");
  const plPreAm = wsPL.addRow(["Preliminary Expense Amortisation", ...pl.map((y) => y.preliminaryAmortisation)]);
  applyRowStyle(plPreAm, 1 + n, "normal");
  const plEBIT = wsPL.addRow([
    "EBIT",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plEBITDA.number}-${c}${plDep.number}-${c}${plPreAm.number}`, result: y.ebit };
    })
  ]);
  applyRowStyle(plEBIT, 1 + n, "subtotal");
  const plIntTL = wsPL.addRow(["Interest on Term Loans", ...pl.map((y) => y.termLoanInterest)]);
  applyRowStyle(plIntTL, 1 + n, "normal");
  const plIntWC = wsPL.addRow(["Interest on Working Capital", ...pl.map((y) => y.workingCapitalInterest)]);
  applyRowStyle(plIntWC, 1 + n, "normal");
  const plFin = wsPL.addRow([
    "Total Finance Costs",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plIntTL.number}+${c}${plIntWC.number}`, result: y.totalFinanceCosts };
    })
  ]);
  applyRowStyle(plFin, 1 + n, "normal");
  const plPBT = wsPL.addRow([
    "Profit Before Tax (PBT)",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plEBIT.number}-${c}${plFin.number}`, result: y.pbt };
    })
  ]);
  applyRowStyle(plPBT, 1 + n, "subtotal");
  const plTax = wsPL.addRow(["Income Tax (Estimated)", ...pl.map((y) => y.incomeTax)]);
  applyRowStyle(plTax, 1 + n, "input");
  const plPAT = wsPL.addRow([
    "Profit After Tax (PAT)",
    ...pl.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${plPBT.number}-${c}${plTax.number}`, result: y.pat };
    })
  ]);
  applyRowStyle(plPAT, 1 + n, "total");
  setupPrint(wsPL);
  const wsBS = wb.addWorksheet("Projected Balance Sheet");
  addSheetTitle(wsBS, "Projected Balance Sheet", "Difference row MUST equal zero \u2014 no silent balancing plugs (INR)", 1 + n);
  wsBS.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsBS.addRow(["Particulars", ...fyHeaders]), 1 + n);
  const bs = output.projectedBS;
  const bCap = wsBS.addRow(["Share / Proprietor Capital", ...bs.map((y) => y.shareCapital + y.additionalCapitalCumulative)]);
  applyRowStyle(bCap, 1 + n, "normal");
  const bRes = wsBS.addRow(["Reserves & Surplus", ...bs.map((y) => y.reservesAndSurplus)]);
  applyRowStyle(bRes, 1 + n, "normal");
  const bEq = wsBS.addRow([
    "Total Equity",
    ...bs.map((y, i) => ({ formula: `${colLetter(i + 2)}${bCap.number}+${colLetter(i + 2)}${bRes.number}`, result: y.totalEquity }))
  ]);
  applyRowStyle(bEq, 1 + n, "subtotal");
  const bTL = wsBS.addRow(["Term Loans", ...bs.map((y) => y.termLoansClosing)]);
  applyRowStyle(bTL, 1 + n, "normal");
  const bUL = wsBS.addRow(["Unsecured Loans", ...bs.map((y) => y.unsecuredLoans)]);
  applyRowStyle(bUL, 1 + n, "normal");
  const bSub = wsBS.addRow(["Subsidy Reserve", ...bs.map((y) => y.subsidyReserve)]);
  applyRowStyle(bSub, 1 + n, "normal");
  const bONCL = wsBS.addRow(["Other Non-Current Liabilities", ...bs.map((y) => y.otherNonCurrentLiabilities)]);
  applyRowStyle(bONCL, 1 + n, "normal");
  const bWC = wsBS.addRow(["Working Capital Borrowings", ...bs.map((y) => y.workingCapitalBorrowings)]);
  applyRowStyle(bWC, 1 + n, "normal");
  const bCr = wsBS.addRow(["Trade Creditors", ...bs.map((y) => y.tradeCreditors)]);
  applyRowStyle(bCr, 1 + n, "normal");
  const bOCL = wsBS.addRow(["Other Current Liabilities", ...bs.map((y) => y.otherCurrentLiabilities)]);
  applyRowStyle(bOCL, 1 + n, "normal");
  const bEL = wsBS.addRow([
    "Total Equity & Liabilities",
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return {
        formula: `${c}${bEq.number}+SUM(${c}${bTL.number}:${c}${bOCL.number})`,
        result: y.totalEquityAndLiabilities
      };
    })
  ]);
  applyRowStyle(bEL, 1 + n, "total");
  wsBS.addRow([]);
  const bNFA = wsBS.addRow(["Net Fixed Assets", ...bs.map((y) => y.netFixedAssets)]);
  applyRowStyle(bNFA, 1 + n, "normal");
  const bInvst = wsBS.addRow(["Investments", ...bs.map((y) => y.investments)]);
  applyRowStyle(bInvst, 1 + n, "normal");
  const bPre = wsBS.addRow(["Unamortised Preliminary Exp.", ...bs.map((y) => y.preliminaryExpensesClosing)]);
  applyRowStyle(bPre, 1 + n, "normal");
  const bInv = wsBS.addRow(["Inventory", ...bs.map((y) => y.inventory)]);
  applyRowStyle(bInv, 1 + n, "normal");
  const bRec = wsBS.addRow(["Trade Receivables", ...bs.map((y) => y.tradeReceivables)]);
  applyRowStyle(bRec, 1 + n, "normal");
  const bCash = wsBS.addRow(["Cash & Bank Balances", ...bs.map((y) => y.cashAndBank)]);
  applyRowStyle(bCash, 1 + n, "normal");
  const bLA = wsBS.addRow(["Loans & Advances", ...bs.map((y) => y.loansAndAdvances)]);
  applyRowStyle(bLA, 1 + n, "normal");
  const bOCA = wsBS.addRow(["Other Current Assets", ...bs.map((y) => y.otherCurrentAssets)]);
  applyRowStyle(bOCA, 1 + n, "normal");
  const bAdj = wsBS.addRow(["Manual Adjustment (Labelled)", ...bs.map((y) => y.manualAdjustment)]);
  applyRowStyle(bAdj, 1 + n, "input");
  const bAssets = wsBS.addRow([
    "Total Assets",
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `SUM(${c}${bNFA.number}:${c}${bAdj.number})`, result: y.totalAssets };
    })
  ]);
  applyRowStyle(bAssets, 1 + n, "total");
  const bDiff = wsBS.addRow([
    "Balance Check (Assets \u2212 E&L)",
    ...bs.map((y, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${bAssets.number}-${c}${bEL.number}`, result: y.difference };
    })
  ]);
  applyRowStyle(bDiff, 1 + n, "subtotal");
  setupPrint(wsBS);
  const wsDSCR = wb.addWorksheet("DSCR");
  addSheetTitle(wsDSCR, "Debt Service Coverage Ratio (DSCR)", output.dscrFormulaNote, 1 + n);
  wsDSCR.columns = [{ width: 32 }, ...fyHeaders.map(() => ({ width: 18 }))];
  styleHeaderRow(wsDSCR.addRow(["Particulars", ...fyHeaders]), 1 + n);
  const dRows = output.dscrSchedule;
  const dPAT = wsDSCR.addRow([
    "Profit After Tax (PAT)",
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plPAT.number}`, result: d.pat }))
  ]);
  applyRowStyle(dPAT, 1 + n, "normal");
  const dDep = wsDSCR.addRow([
    "Add: Depreciation",
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plDep.number}`, result: d.depreciation }))
  ]);
  applyRowStyle(dDep, 1 + n, "normal");
  const dInt = wsDSCR.addRow([
    "Add: Interest on Term Loans",
    ...dRows.map((d, i) => ({ formula: `'Projected P&L'!${colLetter(i + 2)}${plIntTL.number}`, result: d.interestOnTermLoans }))
  ]);
  applyRowStyle(dInt, 1 + n, "normal");
  const dCash = wsDSCR.addRow([
    "Cash Accrual Available (A)",
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return { formula: `SUM(${c}${dPAT.number}:${c}${dInt.number})`, result: d.cashAccrualAvailable };
    })
  ]);
  applyRowStyle(dCash, 1 + n, "subtotal");
  const dPrinc = wsDSCR.addRow(["Principal Repayment (Term Loans)", ...dRows.map((d) => d.principalRepayment)]);
  applyRowStyle(dPrinc, 1 + n, "normal");
  const dIntB = wsDSCR.addRow([
    "Interest on Term Loans",
    ...dRows.map((d, i) => ({ formula: `${colLetter(i + 2)}${dInt.number}`, result: d.interestOnTermLoans }))
  ]);
  applyRowStyle(dIntB, 1 + n, "normal");
  const dDS = wsDSCR.addRow([
    "Total Debt Service (B)",
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return { formula: `${c}${dPrinc.number}+${c}${dIntB.number}`, result: d.totalDebtService };
    })
  ]);
  applyRowStyle(dDS, 1 + n, "subtotal");
  const dRatio = wsDSCR.addRow([
    "Annual DSCR (A \xF7 B)",
    ...dRows.map((d, i) => {
      const c = colLetter(i + 2);
      return {
        formula: `IF(${c}${dDS.number}>0,${c}${dCash.number}/${c}${dDS.number},"N/A")`,
        result: d.dscr ?? "N/A"
      };
    })
  ]);
  applyRowStyle(dRatio, 1 + n, "total", DSCR_FMT);
  wsDSCR.addRow([]);
  const avgRow = wsDSCR.addRow([
    "Average DSCR (Repayment Years Only)",
    {
      formula: `IF(SUM(B${dDS.number}:${colLetter(n + 1)}${dDS.number})>0,SUM(B${dCash.number}:${colLetter(n + 1)}${dCash.number})/SUM(B${dDS.number}:${colLetter(n + 1)}${dDS.number}),"N/A")`,
      result: output.averageDSCR ?? "N/A"
    }
  ]);
  applyRowStyle(avgRow, 2, "total", DSCR_FMT);
  setupPrint(wsDSCR);
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

// lib/document-generation/word.ts
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from "docx";
var MUTED2 = "526071";
var ALT_BG2 = "F4F6F8";
var BORDER_COLOR = "CBD5E1";
var CELL_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR }
};
async function generateProjectWord(project, output, settings, themeId) {
  const theme = resolveReportTheme(themeId);
  const NAVY = hexNoHash(theme.headerBg);
  const ACCENT = hexNoHash(theme.accent);
  const SUB_BG = hexNoHash(theme.subBg);
  const TOTAL_BG = hexNoHash(theme.totalBg);
  const HDR_BG = NAVY;
  function makeTable(headers, rows, rightAlignFrom = 1) {
    const headerRow = new TableRow({
      tableHeader: true,
      children: headers.map(
        (h, i) => new TableCell({
          shading: { fill: HDR_BG, type: ShadingType.CLEAR },
          borders: CELL_BORDER,
          children: [
            new Paragraph({
              alignment: i >= rightAlignFrom ? AlignmentType.RIGHT : AlignmentType.LEFT,
              spacing: { before: 60, after: 60 },
              children: [new TextRun({ text: h, bold: true, color: "FFFFFF", size: 16, font: "Calibri" })]
            })
          ]
        })
      )
    });
    const bodyRows = rows.map(
      (r, rIdx) => new TableRow({
        children: r.cells.map(
          (val, i) => new TableCell({
            shading: r.style === "total" ? { fill: TOTAL_BG, type: ShadingType.CLEAR } : r.style === "subtotal" ? { fill: SUB_BG, type: ShadingType.CLEAR } : rIdx % 2 === 1 ? { fill: ALT_BG2, type: ShadingType.CLEAR } : void 0,
            borders: CELL_BORDER,
            children: [
              new Paragraph({
                alignment: i >= rightAlignFrom ? AlignmentType.RIGHT : AlignmentType.LEFT,
                spacing: { before: 45, after: 45 },
                children: [
                  new TextRun({
                    text: val,
                    bold: r.style === "total" || r.style === "subtotal",
                    color: "111B2B",
                    size: 16,
                    font: "Calibri"
                  })
                ]
              })
            ]
          })
        )
      })
    );
    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [headerRow, ...bodyRows]
    });
  }
  function makeHeading(num, title) {
    return new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 280, after: 120 },
      border: { bottom: { color: ACCENT, size: 8, style: BorderStyle.SINGLE, space: 4 } },
      children: [new TextRun({ text: `${num} ${title}`, bold: true, color: ACCENT, size: 26, font: "Georgia" })]
    });
  }
  function makeSubHeading(text) {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 180, after: 80 },
      children: [new TextRun({ text, bold: true, color: ACCENT, size: 20, font: "Calibri" })]
    });
  }
  function makeBody(text) {
    return text.split(/\n+/).filter((p) => p.trim()).map(
      (p) => new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 40, after: 80, line: 276 },
        children: [new TextRun({ text: p.trim(), color: "111B2B", size: 19, font: "Calibri" })]
      })
    );
  }
  const scale = settings.defaultCurrencyScale || "LAKHS";
  const scaleLabel = getScaleLabel(scale);
  const money = (v) => formatINR(v, { scale, symbol: "\u20B9", showParensForNegative: true });
  const projYearCols = output.fyLabels.map((l) => `${l} (Projected)`);
  const activeChapters = [...project.narratives].filter((c) => c.included).sort((a, b) => a.sortOrder - b.sortOrder);
  const children = [
    // Cover page
    new Paragraph({
      spacing: { before: 600, after: 200 },
      children: [
        new TextRun({
          text: (settings.coverSubtitle || "BANK LOAN PROJECT REPORT").toUpperCase(),
          bold: true,
          color: ACCENT,
          size: 22,
          font: "Calibri"
        })
      ]
    }),
    new Paragraph({
      spacing: { before: 120, after: 160 },
      children: [new TextRun({ text: project.title, bold: true, color: NAVY, size: 46, font: "Georgia" })]
    }),
    new Paragraph({
      spacing: { before: 80, after: 400 },
      border: { bottom: { color: BORDER_COLOR, size: 6, style: BorderStyle.SINGLE, space: 12 } },
      children: [new TextRun({ text: project.business.name, color: MUTED2, size: 28, font: "Georgia" })]
    }),
    makeTable(
      ["Particulars", "Details"],
      [
        { cells: ["Constitution", CONSTITUTION_LABELS[project.constitution] || project.constitution] },
        { cells: ["Business Category", SECTOR_TEMPLATES[project.businessCategory]?.label || project.businessCategory] },
        { cells: ["Nature of Proposal", project.proposalNatures.map((n) => PROPOSAL_NATURE_LABELS[n] || n).join(", ")] },
        { cells: ["Project Location", project.projectLocation || "Not specified"] },
        { cells: ["Projection Period", `${output.fyLabels[0]} to ${output.fyLabels[output.fyLabels.length - 1]}`] },
        { cells: ["Currency Scale", scaleLabel] },
        { cells: ["Total Project Cost", money(output.totalProjectCost)] },
        { cells: ["Proposed Term Loan", money(output.financeByType.TERM_LOAN || 0)] }
      ],
      99
    ),
    new Paragraph({ spacing: { before: 400, after: 60 }, children: [new TextRun({ text: "PREPARED BY", bold: true, color: ACCENT, size: 16, font: "Calibri" })] }),
    new Paragraph({ children: [new TextRun({ text: settings.firmName || settings.consultantName || "[Firm / Consultant Name]", bold: true, size: 22, color: NAVY, font: "Calibri" })] }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: [settings.consultantName, settings.registrationDetails, settings.address, settings.phone, settings.email].filter(Boolean).join("  |  "),
          size: 17,
          color: MUTED2,
          font: "Calibri"
        })
      ]
    }),
    new Paragraph({ children: [new PageBreak()] }),
    // Chapter Outline / Index
    makeHeading("", "Contents"),
    ...activeChapters.map(
      (c, i) => new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text: `${i + 1}. ${c.title}`, size: 19, color: NAVY, font: "Calibri" })]
      })
    ),
    new Paragraph({ children: [new PageBreak()] })
  ];
  activeChapters.forEach((ch, idx) => {
    const num = `${idx + 1}.`;
    children.push(makeHeading(num, ch.title));
    children.push(...makeBody(ch.content));
    if (ch.customTable && ch.customTable.headers.length > 0) {
      children.push(
        makeTable(
          ch.customTable.headers,
          ch.customTable.rows.map((r) => ({ cells: r })),
          99
        )
      );
    }
    if (ch.sectionKey === "promoter_background" && project.business.promoters.length > 0) {
      children.push(
        makeTable(
          ["Name & Designation", "Qualifications", "Experience", "Contribution", "Share %"],
          project.business.promoters.filter((p) => p.includeInReport !== false).map((p) => ({
            cells: [
              `${p.name} (${p.designation})`,
              [p.educationalQualification, p.professionalQualification].filter(Boolean).join(", ") || "\u2014",
              p.relevantBusinessExperience || p.workExperience || "\u2014",
              money(p.capitalContribution || 0),
              formatPercent(p.ownershipPercentage || 0, 1)
            ]
          })),
          3
        )
      );
    }
    if (ch.sectionKey === "project_cost") {
      const rows = project.projectCosts.map((c) => ({
        cells: [c.category.replace(/_/g, " "), c.description || c.subCategory, money(c.amount)]
      }));
      rows.push({ cells: ["Total Project Cost", "", money(output.totalProjectCost)], ...{ style: "total" } });
      children.push(makeTable(["Category", "Particulars", `Amount (${scaleLabel})`], rows, 2));
    }
    if (ch.sectionKey === "means_of_finance") {
      const rows = project.financeSources.map((f) => ({
        cells: [f.sourceType.replace(/_/g, " "), `${f.description || "\u2014"} (${f.status})`, money(f.amount)]
      }));
      rows.push({ cells: ["Total Assured Means of Finance", "Excludes anticipated subsidy", money(output.totalAssuredMeansOfFinance)], ...{ style: "total" } });
      children.push(makeTable(["Source", "Details", `Amount (${scaleLabel})`], rows, 2));
    }
    if (ch.sectionKey === "machinery_equipment" && output.depreciationSchedule.length > 0) {
      const dep = output.depreciationSchedule;
      children.push(makeSubHeading(`Fixed Assets & Depreciation Schedule (${scaleLabel})`));
      children.push(
        makeTable(
          ["Particulars", ...projYearCols],
          [
            { cells: ["Opening Gross Block", ...dep.map((d) => money(d.openingGrossBlock))] },
            { cells: ["Additions during Year", ...dep.map((d) => money(d.additions))] },
            { cells: ["Disposals", ...dep.map((d) => money(d.disposals))] },
            { cells: ["Closing Gross Block", ...dep.map((d) => money(d.closingGrossBlock))], style: "subtotal" },
            { cells: ["Depreciation for Year", ...dep.map((d) => money(d.totalDepreciation))] },
            { cells: ["Closing Accumulated Dep.", ...dep.map((d) => money(d.closingAccumulatedDep))] },
            { cells: ["Closing Net Fixed Assets", ...dep.map((d) => money(d.closingNetBlock))], style: "total" }
          ],
          1
        )
      );
    }
    if (ch.sectionKey === "financial_performance") {
      if (output.historicalPL.length > 0) {
        const hCols = output.historicalPL.map((h) => `${h.fyLabel} (${h.status === "PROVISIONAL" ? "Provisional" : "Actual"})`);
        children.push(makeSubHeading(`Historical Profit & Loss Account (${scaleLabel})`));
        children.push(
          makeTable(
            ["Particulars", ...hCols],
            [
              { cells: ["Total Revenue", ...output.historicalPL.map((h) => money(h.data.totalRevenue))] },
              { cells: ["Direct Costs / COGS", ...output.historicalPL.map((h) => money(h.data.totalDirectCost))] },
              { cells: ["Gross Profit", ...output.historicalPL.map((h) => money(h.data.grossProfit))], style: "subtotal" },
              { cells: ["Operating Expenses", ...output.historicalPL.map((h) => money(h.data.totalOperatingExpenses))] },
              { cells: ["EBITDA", ...output.historicalPL.map((h) => money(h.data.ebitda))], style: "subtotal" },
              { cells: ["Depreciation", ...output.historicalPL.map((h) => money(h.data.depreciation))] },
              { cells: ["Interest", ...output.historicalPL.map((h) => money(h.data.interest))] },
              { cells: ["Profit Before Tax", ...output.historicalPL.map((h) => money(h.data.pbt))] },
              { cells: ["Income Tax", ...output.historicalPL.map((h) => money(h.data.incomeTax))] },
              { cells: ["Profit After Tax (PAT)", ...output.historicalPL.map((h) => money(h.data.pat))], style: "total" }
            ],
            1
          )
        );
      }
      if (output.historicalBS.length > 0) {
        const hCols = output.historicalBS.map((h) => `${h.fyLabel} (${h.status === "PROVISIONAL" ? "Provisional" : "Actual"})`);
        children.push(makeSubHeading(`Historical Balance Sheet (${scaleLabel})`));
        children.push(
          makeTable(
            ["Particulars", ...hCols],
            [
              { cells: ["Total Equity", ...output.historicalBS.map((h) => money(h.data.totalEquity))] },
              { cells: ["Non-Current Liabilities", ...output.historicalBS.map((h) => money(h.data.totalNonCurrentLiabilities))] },
              { cells: ["Current Liabilities", ...output.historicalBS.map((h) => money(h.data.totalCurrentLiabilities))] },
              { cells: ["Total Equity & Liabilities", ...output.historicalBS.map((h) => money(h.data.totalEquityAndLiabilities))], style: "total" },
              { cells: ["Non-Current Assets", ...output.historicalBS.map((h) => money(h.data.totalNonCurrentAssets))] },
              { cells: ["Current Assets", ...output.historicalBS.map((h) => money(h.data.totalCurrentAssets))] },
              { cells: ["Total Assets", ...output.historicalBS.map((h) => money(h.data.totalAssets))], style: "total" },
              { cells: ["Balance Check (A \u2212 E&L)", ...output.historicalBS.map((h) => money(h.data.difference))], style: "subtotal" }
            ],
            1
          )
        );
      }
    }
    if (ch.sectionKey === "financial_projections") {
      const pl = output.projectedPL;
      children.push(makeSubHeading(`Projected Profit & Loss Account (${scaleLabel})`));
      children.push(
        makeTable(
          ["Particulars", ...projYearCols],
          [
            { cells: ["Revenue from Operations", ...pl.map((y) => money(y.revenueFromOperations))] },
            { cells: ["Other Income", ...pl.map((y) => money(y.otherIncome))] },
            { cells: ["Total Income", ...pl.map((y) => money(y.totalIncome))], style: "subtotal" },
            { cells: ["Direct Costs / Purchases", ...pl.map((y) => money(y.directCosts))] },
            { cells: ["Gross Profit", ...pl.map((y) => money(y.grossProfit))], style: "subtotal" },
            { cells: ["Employee Expenses", ...pl.map((y) => money(y.employeeExpenses))] },
            { cells: ["Other Operating Expenses", ...pl.map((y) => money(y.otherOperatingExpenses))] },
            { cells: ["EBITDA", ...pl.map((y) => money(y.ebitda))], style: "subtotal" },
            { cells: ["Depreciation", ...pl.map((y) => money(y.depreciation))] },
            { cells: ["Pre-operative Amortisation", ...pl.map((y) => money(y.preliminaryAmortisation))] },
            { cells: ["EBIT", ...pl.map((y) => money(y.ebit))] },
            { cells: ["Finance Costs (TL + WC)", ...pl.map((y) => money(y.totalFinanceCosts))] },
            { cells: ["Profit Before Tax", ...pl.map((y) => money(y.pbt))] },
            { cells: ["Income Tax", ...pl.map((y) => money(y.incomeTax))] },
            { cells: ["Profit After Tax (PAT)", ...pl.map((y) => money(y.pat))], style: "total" }
          ],
          1
        )
      );
      const bs = output.projectedBS;
      children.push(makeSubHeading(`Projected Balance Sheet (${scaleLabel})`));
      children.push(
        makeTable(
          ["Equity & Liabilities", ...projYearCols],
          [
            { cells: ["Share / Proprietor Capital", ...bs.map((y) => money(y.shareCapital + y.additionalCapitalCumulative))] },
            { cells: ["Reserves & Surplus", ...bs.map((y) => money(y.reservesAndSurplus))] },
            { cells: ["Total Equity", ...bs.map((y) => money(y.totalEquity))], style: "subtotal" },
            { cells: ["Term Loans", ...bs.map((y) => money(y.termLoansClosing))] },
            { cells: ["Unsecured Loans & Subsidy", ...bs.map((y) => money(y.unsecuredLoans + y.subsidyReserve))] },
            { cells: ["Other Non-Current Liab.", ...bs.map((y) => money(y.otherNonCurrentLiabilities))] },
            { cells: ["Working Capital Borrowings", ...bs.map((y) => money(y.workingCapitalBorrowings))] },
            { cells: ["Trade Creditors", ...bs.map((y) => money(y.tradeCreditors))] },
            { cells: ["Other Current Liabilities", ...bs.map((y) => money(y.otherCurrentLiabilities))] },
            { cells: ["Total Equity & Liabilities", ...bs.map((y) => money(y.totalEquityAndLiabilities))], style: "total" }
          ],
          1
        )
      );
      children.push(
        makeTable(
          ["Assets", ...projYearCols],
          [
            { cells: ["Gross Fixed Assets", ...bs.map((y) => money(y.grossFixedAssets))] },
            { cells: ["Less: Accum. Depreciation", ...bs.map((y) => money(y.accumulatedDepreciation))] },
            { cells: ["Net Fixed Assets", ...bs.map((y) => money(y.netFixedAssets))], style: "subtotal" },
            { cells: ["Investments", ...bs.map((y) => money(y.investments))] },
            { cells: ["Unamortised Pre-op Expenses", ...bs.map((y) => money(y.preliminaryExpensesClosing))] },
            { cells: ["Inventory", ...bs.map((y) => money(y.inventory))] },
            { cells: ["Trade Receivables", ...bs.map((y) => money(y.tradeReceivables))] },
            { cells: ["Cash & Bank Balances", ...bs.map((y) => money(y.cashAndBank))] },
            { cells: ["Loans, Adv. & Other CA", ...bs.map((y) => money(y.loansAndAdvances + y.otherCurrentAssets))] },
            { cells: ["Total Assets", ...bs.map((y) => money(y.totalAssets))], style: "total" },
            { cells: ["Balance Check (A \u2212 E&L)", ...bs.map((y) => money(y.difference))], style: "subtotal" }
          ],
          1
        )
      );
    }
    if (ch.sectionKey === "loan_repayment" && output.loanSchedulesByYear.length > 0) {
      children.push(
        makeTable(
          ["Facility", "FY (Projected)", "Opening", "Interest", "Principal", "Total Service", "Closing"],
          output.loanSchedulesByYear.map((r) => ({
            cells: [
              r.loanName,
              r.fyLabel,
              money(r.openingBalance),
              money(r.interest),
              money(r.principal),
              money(r.totalDebtService),
              money(r.closingBalance)
            ]
          })),
          2
        )
      );
    }
    if (ch.sectionKey === "dscr_analysis") {
      children.push(
        makeTable(
          ["Particulars", ...projYearCols],
          [
            { cells: ["Profit After Tax", ...output.dscrSchedule.map((d) => money(d.pat))] },
            { cells: ["Add: Depreciation", ...output.dscrSchedule.map((d) => money(d.depreciation))] },
            { cells: ["Add: Term Loan Interest", ...output.dscrSchedule.map((d) => money(d.interestOnTermLoans))] },
            { cells: ["Cash Accrual Available (A)", ...output.dscrSchedule.map((d) => money(d.cashAccrualAvailable))], style: "subtotal" },
            { cells: ["Total Debt Service (B)", ...output.dscrSchedule.map((d) => money(d.totalDebtService))], style: "subtotal" },
            { cells: ["Annual DSCR (A \xF7 B)", ...output.dscrSchedule.map((d) => formatDSCR(d.dscr))], style: "total" }
          ],
          1
        )
      );
      children.push(...makeBody(`Average DSCR (${output.dscrRepaymentYearsCount} repayment year(s)): ${formatDSCR(output.averageDSCR)}. ${output.dscrFormulaNote}`));
    }
  });
  children.push(makeSubHeading("Disclaimer & Basis of Preparation"));
  children.push(...makeBody(settings.disclaimerText || ""));
  children.push(
    new Paragraph({
      spacing: { before: 400, after: 120 },
      children: [new TextRun({ text: `For ${settings.firmName || settings.consultantName || "Preparing Professional"}`, size: 19, color: NAVY, font: "Calibri" })]
    }),
    new Paragraph({
      spacing: { before: 300 },
      children: [new TextRun({ text: "Signature: __________________________", bold: true, size: 19, color: NAVY, font: "Calibri" })]
    })
  );
  const doc = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${project.business.name} \u2014 ${project.title} (${scaleLabel})`,
                    size: 15,
                    color: MUTED2,
                    font: "Calibri"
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
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${settings.footerText || "Project Report"}  |  Page `, size: 15, color: MUTED2, font: "Calibri" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 15, color: MUTED2, font: "Calibri" }),
                  new TextRun({ text: " of ", size: 15, color: MUTED2, font: "Calibri" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 15, color: MUTED2, font: "Calibri" })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });
  return Packer.toBuffer(doc);
}

// server.ts
var ALLOWED_DOC_EXTS = /* @__PURE__ */ new Set([".pdf", ".png", ".jpg", ".jpeg", ".csv", ".xlsx", ".xls", ".doc", ".docx", ".txt"]);
var ALLOWED_LOGO_EXTS = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg"]);
var MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
function sanitizeDownloadName(raw) {
  return (raw || "project-report").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 80) || "project-report";
}
function decodeBase64DataUrl(dataUrl) {
  const m = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  return { mime: m[1], buffer: Buffer.from(m[2], "base64") };
}
async function startServer() {
  getDb();
  fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
  const app = express();
  app.use(express.json({ limit: "25mb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: "local-sqlite-rule-based" });
  });
  app.get("/api/templates", (_req, res) => {
    res.json({ templates: ALL_BUSINESS_CATEGORIES });
  });
  app.get("/api/dashboard", (_req, res) => {
    res.json(getDashboardStats());
  });
  app.get("/api/settings", (_req, res) => {
    res.json(getSettings());
  });
  app.put("/api/settings", (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid settings payload", details: parsed.error.flatten() });
      return;
    }
    const saved = saveSettings(parsed.data);
    res.json(saved);
  });
  app.post("/api/settings/logo", (req, res) => {
    const { fileName, dataUrl } = req.body || {};
    if (typeof fileName !== "string" || typeof dataUrl !== "string") {
      res.status(400).json({ error: "fileName and dataUrl are required" });
      return;
    }
    const ext = path3.extname(fileName).toLowerCase();
    if (!ALLOWED_LOGO_EXTS.has(ext)) {
      res.status(400).json({ error: "Logo must be a PNG or JPG image." });
      return;
    }
    const decoded = decodeBase64DataUrl(dataUrl);
    if (!decoded || decoded.buffer.length === 0 || decoded.buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: "Invalid or oversized image (max 5 MB)." });
      return;
    }
    const storedName = `logo_${crypto2.randomUUID()}${ext}`;
    const target = safeUploadPath(storedName);
    if (!target) {
      res.status(400).json({ error: "Invalid file path" });
      return;
    }
    fs3.writeFileSync(target, decoded.buffer);
    const current = getSettings();
    const updated = saveSettings({ ...current, logoFilename: storedName });
    res.json(updated);
  });
  app.get("/api/uploads/:filename", (req, res) => {
    const target = safeUploadPath(req.params.filename);
    if (!target || !fs3.existsSync(target)) {
      res.status(404).json({ error: "File not found" });
      return;
    }
    res.sendFile(target);
  });
  app.get("/api/businesses", (_req, res) => {
    res.json({ businesses: listBusinesses() });
  });
  app.get("/api/businesses/:id", (req, res) => {
    const biz = getBusiness(req.params.id);
    if (!biz) {
      res.status(404).json({ error: "Business not found" });
      return;
    }
    res.json(biz);
  });
  app.post("/api/businesses", (req, res) => {
    const parsed = businessCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
      return;
    }
    const created = createBusiness(parsed.data);
    res.status(201).json(created);
  });
  app.put("/api/businesses/:id", (req, res) => {
    const parsed = businessCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
      return;
    }
    const updated = updateBusiness(req.params.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: "Business not found" });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/businesses/:id", (req, res) => {
    const ok = deleteBusiness(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Business not found" });
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/projects", (_req, res) => {
    res.json({ projects: listProjects() });
  });
  app.get("/api/projects/:id", (req, res) => {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: "Project report not found" });
      return;
    }
    res.json(project);
  });
  app.post("/api/projects", (req, res) => {
    const parsed = projectCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
      return;
    }
    const created = createProject(parsed.data);
    res.status(201).json(created);
  });
  app.put("/api/projects/:id", (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || !body.business || !body.assumptions) {
      res.status(400).json({ error: "Invalid project report payload" });
      return;
    }
    const updated = saveProject(req.params.id, body);
    if (!updated) {
      res.status(404).json({ error: "Project report not found" });
      return;
    }
    res.json(updated);
  });
  app.delete("/api/projects/:id", (req, res) => {
    const ok = deleteProject(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Project report not found" });
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/projects/:id/duplicate", (req, res) => {
    const copy = duplicateProject(req.params.id);
    if (!copy) {
      res.status(404).json({ error: "Project report not found" });
      return;
    }
    res.status(201).json(copy);
  });
  app.post("/api/projects/:id/documents", (req, res) => {
    const project = getProject(req.params.id);
    if (!project) {
      res.status(404).json({ error: "Project report not found" });
      return;
    }
    const { fileName, docCategory, dataUrl } = req.body || {};
    if (typeof fileName !== "string" || typeof dataUrl !== "string") {
      res.status(400).json({ error: "fileName and dataUrl are required" });
      return;
    }
    const ext = path3.extname(fileName).toLowerCase();
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      res.status(400).json({ error: `Unsupported file type (${ext}). Allowed: PDF, PNG, JPG, CSV, XLSX, DOCX, TXT.` });
      return;
    }
    const decoded = decodeBase64DataUrl(dataUrl);
    if (!decoded || decoded.buffer.length === 0 || decoded.buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: "Invalid or oversized file (max 5 MB)." });
      return;
    }
    const storedName = `doc_${crypto2.randomUUID()}${ext}`;
    const target = safeUploadPath(storedName);
    if (!target) {
      res.status(400).json({ error: "Invalid file path" });
      return;
    }
    fs3.writeFileSync(target, decoded.buffer);
    const savedDoc = addSupportingDocument({
      projectReportId: project.id,
      fileName: path3.basename(fileName).slice(0, 180),
      storedName,
      fileType: decoded.mime,
      docCategory: typeof docCategory === "string" ? docCategory.slice(0, 80) : "Other Registration",
      fileSize: decoded.buffer.length
    });
    res.status(201).json(savedDoc);
  });
  app.delete("/api/projects/:id/documents/:docId", (req, res) => {
    const ok = deleteSupportingDocument(req.params.id, req.params.docId);
    if (!ok) {
      res.status(404).json({ error: "Document not found" });
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/projects/:id/audit-logs", (req, res) => {
    res.json({ logs: getAuditLogs(req.params.id) });
  });
  app.get("/api/projects/:id/export/pdf", async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: "Project report not found" });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === "string" ? req.query.theme : void 0;
      const buffer = await generateProjectPDF(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Project_Report.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error("PDF export failed:", err);
      res.status(500).json({ error: "Failed to generate PDF report." });
    }
  });
  app.get("/api/projects/:id/export/excel", async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: "Project report not found" });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === "string" ? req.query.theme : void 0;
      const buffer = await generateProjectExcel(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Financial_Model.xlsx`;
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error("Excel export failed:", err);
      res.status(500).json({ error: "Failed to generate Excel workbook." });
    }
  });
  app.get("/api/projects/:id/export/word", async (req, res) => {
    try {
      const project = getProject(req.params.id);
      if (!project) {
        res.status(404).json({ error: "Project report not found" });
        return;
      }
      const settings = getSettings();
      const output = runFinancialEngine(project);
      const themeId = typeof req.query.theme === "string" ? req.query.theme : void 0;
      const buffer = await generateProjectWord(project, output, settings, themeId);
      const fname = `${sanitizeDownloadName(project.business.name || project.title)}_Project_Report.docx`;
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
      res.send(buffer);
    } catch (err) {
      console.error("Word export failed:", err);
      res.status(500).json({ error: "Failed to generate Word document." });
    }
  });
  app.get("/api/backup", (_req, res) => {
    const bundle = createBackupBundle();
    const fname = `arthareport_backup_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.send(JSON.stringify(bundle));
  });
  app.post("/api/restore", (req, res) => {
    try {
      const result = restoreBackupBundle(req.body);
      res.json({ ok: true, restored: result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Restore failed." });
    }
  });
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path3.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path3.join(distPath, "index.html"));
    });
  }
  const port = Number(process.env.PORT) || 3e3;
  app.listen(port, "0.0.0.0", () => {
    console.log(`ArthaReport local server running on http://localhost:${port}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
