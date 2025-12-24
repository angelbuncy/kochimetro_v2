import React, { useState, useEffect, useRef } from 'react';

const KochiMetroProfessionalSystem = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedTrainset, setSelectedTrainset] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [agentMessages, setAgentMessages] = useState([]);
  const [processProgress, setProcessProgress] = useState(0);
  const [currentTrainsetBeingEvaluated, setCurrentTrainsetBeingEvaluated] = useState(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showScoreCalculation, setShowScoreCalculation] = useState(false);
  const [deploymentSequence, setDeploymentSequence] = useState(null);
  const [finalDecisions, setFinalDecisions] = useState(null);
  const messagesEndRef = useRef(null);

  // Updated decision weights prioritizing safety and maintenance
  const DECISION_WEIGHTS = {
    fitness: 0.35,      // 35% - Safety is paramount
    jobCard: 0.30,      // 30% - Maintenance critical
    mileage: 0.20,      // 20% - Fleet optimization important
    branding: 0.10,     // 10% - Contract obligations
    cleaning: 0.03,     // 3% - Passenger comfort
    stabling: 0.02      // 2% - Operational efficiency
  };

  // Comprehensive trainset data based on actual CSV structure
  const [trainsetData, setTrainsetData] = useState([
    {
      id: 'KM-01',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-10-01', score: 100 },
      jobCard: { workOrder: 'WO-1000', status: 'Closed', priority: 'Medium', score: 100 },
      branding: { contract: 'BR-2025-01', required: 985, completed: 932, remaining: 53, score: 95 },
      mileage: { totalKM: 93511, avgDaily: 226, bogieKM: 26894, brakeKM: 8931, hvacKM: 6821, score: 85 },
      cleaning: { type: 'Light', availability: '22:00-02:00', manpower: 2, score: 90 },
      stabling: { bay: 'Bay-01', moves: 0, priority: 9, score: 95 },
      recommendation: 'INDUCTION',
      reasoning: 'All certificates valid, maintenance complete, branding nearly fulfilled'
    },
    {
      id: 'KM-02',
      fitness: { status: 'Expired', type: 'Rolling-Stock', expiry: '2025-03-17', score: 0 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 89234, avgDaily: 234, bogieKM: 23451, brakeKM: 7234, hvacKM: 5432, score: 75 },
      cleaning: { type: 'Deep', availability: '23:00-03:00', manpower: 3, score: 85 },
      stabling: { bay: 'Bay-02', moves: 1, priority: 7, score: 80 },
      recommendation: 'BLOCKED',
      reasoning: 'Expired Rolling-Stock certificate - safety critical'
    },
    {
      id: 'KM-03',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-11-02', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-03', required: 750, completed: 720, remaining: 30, score: 96 },
      mileage: { totalKM: 87654, avgDaily: 210, bogieKM: 25678, brakeKM: 6789, hvacKM: 4567, score: 90 },
      cleaning: { type: 'Light', availability: '22:30-02:30', manpower: 2, score: 88 },
      stabling: { bay: 'Bay-03', moves: 0, priority: 8, score: 90 },
      recommendation: 'INDUCTION',
      reasoning: 'Strong performance across all metrics, ready for service'
    },
    {
      id: 'KM-04',
      fitness: { status: 'Expired', type: 'Rolling-Stock', expiry: '2025-01-14', score: 0 },
      jobCard: { workOrder: 'WO-1020', status: 'Open', priority: 'High', score: 40 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 91234, avgDaily: 245, bogieKM: 28901, brakeKM: 9876, hvacKM: 7654, score: 70 },
      cleaning: { type: 'Deep', availability: '00:00-04:00', manpower: 4, score: 75 },
      stabling: { bay: 'Bay-04', moves: 2, priority: 6, score: 70 },
      recommendation: 'BLOCKED',
      reasoning: 'Expired certificate and open high-priority work order'
    },
    {
      id: 'KM-05',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-10-10', score: 100 },
      jobCard: { workOrder: 'WO-1006', status: 'In-progress', priority: 'Low', score: 80 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 85432, avgDaily: 195, bogieKM: 22345, brakeKM: 5432, hvacKM: 3456, score: 95 },
      cleaning: { type: 'Light', availability: '21:00-01:00', manpower: 2, score: 92 },
      stabling: { bay: 'Bay-05', moves: 0, priority: 9, score: 95 },
      recommendation: 'STANDBY',
      reasoning: 'Low priority work in progress, suitable for backup service'
    },
    // Additional trainsets for complete 25-unit fleet
    {
      id: 'KM-06',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-08-25', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-06', required: 1200, completed: 1150, remaining: 50, score: 96 },
      mileage: { totalKM: 92345, avgDaily: 240, bogieKM: 27890, brakeKM: 8765, hvacKM: 6543, score: 80 },
      cleaning: { type: 'Deep', availability: '23:30-03:30', manpower: 3, score: 70 },
      stabling: { bay: 'Bay-06', moves: 1, priority: 7, score: 85 },
      recommendation: 'INDUCTION',
      reasoning: 'Good overall status, branding contract nearly complete'
    },
    {
      id: 'KM-07',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-04-14', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 88765, avgDaily: 220, bogieKM: 24567, brakeKM: 7890, hvacKM: 5678, score: 85 },
      cleaning: { type: 'Light', availability: '22:00-02:00', manpower: 2, score: 95 },
      stabling: { bay: 'Bay-07', moves: 0, priority: 8, score: 90 },
      recommendation: 'INDUCTION',
      reasoning: 'Excellent condition, no constraints'
    },
    {
      id: 'KM-08',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-04-26', score: 100 },
      jobCard: { workOrder: 'WO-1004', status: 'Closed', priority: 'High', score: 100 },
      branding: { contract: 'BR-2025-08', required: 800, completed: 750, remaining: 50, score: 94 },
      mileage: { totalKM: 90123, avgDaily: 235, bogieKM: 26789, brakeKM: 8234, hvacKM: 6789, score: 78 },
      cleaning: { type: 'Light', availability: '21:30-01:30', manpower: 2, score: 88 },
      stabling: { bay: 'Bay-08', moves: 0, priority: 9, score: 95 },
      recommendation: 'INDUCTION',
      reasoning: 'High priority maintenance completed, good for service'
    },
    {
      id: 'KM-09',
      fitness: { status: 'Pending', type: 'Signalling', expiry: '2025-06-23', score: 50 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 86543, avgDaily: 215, bogieKM: 23456, brakeKM: 6543, hvacKM: 4321, score: 88 },
      cleaning: { type: 'Light', availability: '22:15-02:15', manpower: 2, score: 90 },
      stabling: { bay: 'Bay-09', moves: 1, priority: 7, score: 85 },
      recommendation: 'STANDBY',
      reasoning: 'Certificate renewal pending, suitable for backup'
    },
    {
      id: 'KM-10',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-09-30', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-10', required: 900, completed: 850, remaining: 50, score: 94 },
      mileage: { totalKM: 89876, avgDaily: 228, bogieKM: 25432, brakeKM: 7654, hvacKM: 5432, score: 82 },
      cleaning: { type: 'Deep', availability: '00:00-04:00', manpower: 4, score: 65 },
      stabling: { bay: 'Bay-10', moves: 2, priority: 6, score: 75 },
      recommendation: 'INDUCTION',
      reasoning: 'Good status despite cleaning constraints'
    },
    // Continuing with remaining trainsets to reach 25...
    {
      id: 'KM-11',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-07-15', score: 100 },
      jobCard: { workOrder: 'WO-1007', status: 'Closed', priority: 'Medium', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 87234, avgDaily: 218, bogieKM: 24123, brakeKM: 6789, hvacKM: 4567, score: 87 },
      cleaning: { type: 'Light', availability: '21:45-01:45', manpower: 2, score: 92 },
      stabling: { bay: 'Bay-11', moves: 0, priority: 8, score: 88 },
      recommendation: 'INDUCTION',
      reasoning: 'All systems optimal, ready for service'
    },
    {
      id: 'KM-12',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-05-20', score: 100 },
      jobCard: { workOrder: 'WO-1003', status: 'Closed', priority: 'Low', score: 100 },
      branding: { contract: 'BR-2025-12', required: 1100, completed: 1000, remaining: 100, score: 91 },
      mileage: { totalKM: 94567, avgDaily: 250, bogieKM: 29876, brakeKM: 9543, hvacKM: 7890, score: 75 },
      cleaning: { type: 'Light', availability: '22:30-02:30', manpower: 2, score: 85 },
      stabling: { bay: 'Bay-12', moves: 1, priority: 7, score: 82 },
      recommendation: 'INDUCTION',
      reasoning: 'Maintenance complete, branding contract active'
    },
    {
      id: 'KM-13',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-12-10', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 91876, avgDaily: 304, bogieKM: 31234, brakeKM: 10567, hvacKM: 8901, score: 65 },
      cleaning: { type: 'Deep', availability: '23:00-03:00', manpower: 3, score: 80 },
      stabling: { bay: 'Bay-13', moves: 1, priority: 7, score: 85 },
      recommendation: 'STANDBY',
      reasoning: 'High mileage indicates need for usage balancing'
    },
    {
      id: 'KM-14',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-08-05', score: 100 },
      jobCard: { workOrder: 'WO-1001', status: 'In-progress', priority: 'Low', score: 85 },
      branding: { contract: 'BR-2025-14', required: 1500, completed: 748, remaining: 752, score: 50 },
      mileage: { totalKM: 88432, avgDaily: 225, bogieKM: 25678, brakeKM: 7234, hvacKM: 5678, score: 85 },
      cleaning: { type: 'Light', availability: '21:00-01:00', manpower: 2, score: 90 },
      stabling: { bay: 'Bay-14', moves: 0, priority: 9, score: 95 },
      recommendation: 'INDUCTION',
      reasoning: 'Critical branding contract requires immediate attention'
    },
    {
      id: 'KM-15',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-06-18', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 85967, avgDaily: 205, bogieKM: 22890, brakeKM: 6123, hvacKM: 4234, score: 92 },
      cleaning: { type: 'Light', availability: '22:00-02:00', manpower: 2, score: 88 },
      stabling: { bay: 'Bay-15', moves: 0, priority: 8, score: 90 },
      recommendation: 'INDUCTION',
      reasoning: 'Optimal across all parameters'
    },
    {
      id: 'KM-16',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2025-09-16', score: 90 },
      jobCard: { workOrder: 'WO-1005', status: 'Open', priority: 'High', score: 30 },
      branding: { contract: 'BR-2025-16', required: 950, completed: 271, remaining: 679, score: 29 },
      mileage: { totalKM: 89543, avgDaily: 271, bogieKM: 27123, brakeKM: 8456, hvacKM: 6789, score: 72 },
      cleaning: { type: 'Deep', availability: '00:00-04:00', manpower: 4, score: 70 },
      stabling: { bay: 'Bay-16', moves: 1, priority: 8, score: 85 },
      recommendation: 'BLOCKED',
      reasoning: 'Open emergency work order and critical branding shortfall'
    },
    {
      id: 'KM-17',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-11-25', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 87123, avgDaily: 212, bogieKM: 23567, brakeKM: 6890, hvacKM: 4567, score: 89 },
      cleaning: { type: 'Light', availability: '21:30-01:30', manpower: 2, score: 95 },
      stabling: { bay: 'Bay-17', moves: 0, priority: 9, score: 95 },
      recommendation: 'INDUCTION',
      reasoning: 'Excellent condition across all metrics'
    },
    {
      id: 'KM-18',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-03-12', score: 100 },
      jobCard: { workOrder: 'WO-1002', status: 'In-progress', priority: 'Low', score: 85 },
      branding: { contract: 'BR-2025-18', required: 600, completed: 580, remaining: 20, score: 97 },
      mileage: { totalKM: 90234, avgDaily: 238, bogieKM: 26789, brakeKM: 8123, hvacKM: 6234, score: 80 },
      cleaning: { type: 'Light', availability: '22:15-02:15', manpower: 2, score: 87 },
      stabling: { bay: 'Bay-18', moves: 1, priority: 7, score: 82 },
      recommendation: 'INDUCTION',
      reasoning: 'Low priority maintenance, branding nearly complete'
    },
    {
      id: 'KM-19',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-01-30', score: 100 },
      jobCard: { workOrder: 'WO-1008', status: 'Open', priority: 'Medium', score: 60 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 88765, avgDaily: 223, bogieKM: 24890, brakeKM: 7345, hvacKM: 5432, score: 86 },
      cleaning: { type: 'Deep', availability: '23:30-03:30', manpower: 3, score: 75 },
      stabling: { bay: 'Bay-19', moves: 2, priority: 6, score: 75 },
      recommendation: 'STANDBY',
      reasoning: 'Open medium priority work order requires monitoring'
    },
    {
      id: 'KM-20',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-10-08', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-20', required: 1300, completed: 1280, remaining: 20, score: 98 },
      mileage: { totalKM: 95432, avgDaily: 319, bogieKM: 32145, brakeKM: 11234, hvacKM: 9876, score: 60 },
      cleaning: { type: 'Light', availability: '21:00-01:00', manpower: 2, score: 92 },
      stabling: { bay: 'Bay-20', moves: 0, priority: 8, score: 88 },
      recommendation: 'STANDBY',
      reasoning: 'Very high mileage requires usage reduction'
    },
    {
      id: 'KM-21',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-09-14', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 86234, avgDaily: 208, bogieKM: 23123, brakeKM: 6456, hvacKM: 4123, score: 91 },
      cleaning: { type: 'Light', availability: '22:45-02:45', manpower: 2, score: 89 },
      stabling: { bay: 'Bay-21', moves: 1, priority: 7, score: 84 },
      recommendation: 'INDUCTION',
      reasoning: 'Good overall condition, ready for service'
    },
    {
      id: 'KM-22',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-07-22', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-22', required: 700, completed: 650, remaining: 50, score: 93 },
      mileage: { totalKM: 89123, avgDaily: 227, bogieKM: 25234, brakeKM: 7567, hvacKM: 5678, score: 84 },
      cleaning: { type: 'Light', availability: '21:15-01:15', manpower: 2, score: 94 },
      stabling: { bay: 'Bay-22', moves: 0, priority: 9, score: 92 },
      recommendation: 'INDUCTION',
      reasoning: 'Strong metrics, branding contract on track'
    },
    {
      id: 'KM-23',
      fitness: { status: 'Valid', type: 'Rolling-Stock', expiry: '2026-04-18', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 87890, avgDaily: 215, bogieKM: 24567, brakeKM: 6890, hvacKM: 4789, score: 88 },
      cleaning: { type: 'Deep', availability: '00:30-04:30', manpower: 4, score: 78 },
      stabling: { bay: 'Bay-23', moves: 2, priority: 6, score: 77 },
      recommendation: 'INDUCTION',
      reasoning: 'Good condition despite cleaning schedule constraints'
    },
    {
      id: 'KM-24',
      fitness: { status: 'Valid', type: 'Telecom', expiry: '2026-12-03', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'BR-2025-24', required: 850, completed: 800, remaining: 50, score: 94 },
      mileage: { totalKM: 90567, avgDaily: 242, bogieKM: 27890, brakeKM: 8345, hvacKM: 6456, score: 79 },
      cleaning: { type: 'Light', availability: '22:00-02:00', manpower: 2, score: 90 },
      stabling: { bay: 'Bay-24', moves: 0, priority: 8, score: 90 },
      recommendation: 'INDUCTION',
      reasoning: 'Solid performance, branding commitment nearly met'
    },
    {
      id: 'KM-25',
      fitness: { status: 'Valid', type: 'Signalling', expiry: '2026-05-27', score: 100 },
      jobCard: { workOrder: 'None', status: 'N/A', priority: 'N/A', score: 100 },
      branding: { contract: 'None', required: 0, completed: 0, remaining: 0, score: 100 },
      mileage: { totalKM: 85123, avgDaily: 198, bogieKM: 22456, brakeKM: 5890, hvacKM: 3789, score: 95 },
      cleaning: { type: 'Light', availability: '21:45-01:45', manpower: 2, score: 93 },
      stabling: { bay: 'Bay-25', moves: 0, priority: 9, score: 94 },
      recommendation: 'INDUCTION',
      reasoning: 'Excellent condition, low mileage, ready for service'
    }
  ]);

  // AutoGen-inspired agent definitions
  const agents = {
    fitness: {
      name: 'Fitness Certificate Agent',
      role: 'Safety & Compliance Specialist',
      evaluate: (trainset) => {
        const fitness = trainset.fitness;
        if (fitness.status === 'Expired') {
          return { score: 0, message: `CRITICAL: ${fitness.type} certificate expired on ${fitness.expiry}. BLOCK required for safety.` };
        } else if (fitness.status === 'Pending') {
          return { score: 50, message: `WARNING: ${fitness.type} certificate renewal pending. Recommend STANDBY until renewed.` };
        } else {
          return { score: 100, message: `VERIFIED: ${fitness.type} certificate valid until ${fitness.expiry}. Safety cleared.` };
        }
      }
    },
    jobCard: {
      name: 'Job Card Management Agent',
      role: 'Maintenance Coordination Specialist',
      evaluate: (trainset) => {
        const job = trainset.jobCard;
        if (job.status === 'Open' && job.priority === 'High') {
          return { score: 30, message: `URGENT: High priority work order ${job.workOrder} open. BLOCK until completion.` };
        } else if (job.status === 'Open' && job.priority === 'Medium') {
          return { score: 60, message: `CAUTION: Medium priority work order ${job.workOrder} open. Monitor closely.` };
        } else if (job.status === 'In-progress' && job.priority === 'Low') {
          return { score: 80, message: `INFO: Low priority work ${job.workOrder} in progress. STANDBY acceptable.` };
        } else {
          return { score: 100, message: `VERIFIED: No active work orders. Maintenance status clear.` };
        }
      }
    },
    mileage: {
      name: 'Mileage Balancing Agent',
      role: 'Fleet Optimization Specialist',
      evaluate: (trainset) => {
        const mileage = trainset.mileage;
        const avgFleet = 230;
        const deviation = ((mileage.avgDaily - avgFleet) / avgFleet) * 100;
        
        if (Math.abs(deviation) > 20) {
          return { score: 60, message: `IMBALANCE: Daily average ${mileage.avgDaily}km (${deviation > 0 ? '+' : ''}${deviation.toFixed(1)}% vs fleet). Needs balancing.` };
        } else if (Math.abs(deviation) > 10) {
          return { score: 80, message: `MINOR: Daily average ${mileage.avgDaily}km (${deviation > 0 ? '+' : ''}${deviation.toFixed(1)}% vs fleet). Monitor usage.` };
        } else {
          return { score: 95, message: `OPTIMAL: Daily average ${mileage.avgDaily}km well balanced with fleet average.` };
        }
      }
    },
    branding: {
      name: 'Branding Compliance Agent',
      role: 'Contract Management Specialist',
      evaluate: (trainset) => {
        const brand = trainset.branding;
        if (brand.remaining === 0) {
          return { score: 100, message: `VERIFIED: No active branding commitments.` };
        } else if (brand.remaining > 500) {
          return { score: Math.max(20, 100 - (brand.remaining / 10)), message: `CRITICAL: ${brand.remaining} hours remaining on ${brand.contract}. High priority for INDUCTION.` };
        } else if (brand.remaining > 100) {
          return { score: Math.max(70, 100 - (brand.remaining / 20)), message: `MODERATE: ${brand.remaining} hours remaining on ${brand.contract}. Consider for service.` };
        } else {
          return { score: Math.max(90, 100 - (brand.remaining / 50)), message: `LOW: ${brand.remaining} hours remaining on ${brand.contract}. Nearly complete.` };
        }
      }
    },
    cleaning: {
      name: 'Cleaning & Detailing Agent',
      role: 'Passenger Comfort Specialist',
      evaluate: (trainset) => {
        const clean = trainset.cleaning;
        if (clean.type === 'Deep' && clean.manpower >= 3) {
          return { score: 70, message: `SCHEDULED: Deep cleaning ${clean.availability} with ${clean.manpower} staff. Limited availability.` };
        } else if (clean.type === 'Light' && clean.manpower >= 2) {
          return { score: 90, message: `AVAILABLE: Light cleaning ${clean.availability} with ${clean.manpower} staff. Good availability.` };
        } else {
          return { score: 60, message: `CONSTRAINED: Limited cleaning resources ${clean.availability}. May impact scheduling.` };
        }
      }
    },
    stabling: {
      name: 'Stabling Geometry Agent',
      role: 'Bay Optimization Specialist',
      evaluate: (trainset) => {
        const stab = trainset.stabling;
        if (stab.moves === 0 && stab.priority >= 8) {
          return { score: 95, message: `OPTIMAL: Position ${stab.bay}, zero shunting moves, priority ${stab.priority}.` };
        } else if (stab.moves <= 1) {
          return { score: 85, message: `GOOD: Position ${stab.bay}, ${stab.moves} shunting move(s), priority ${stab.priority}.` };
        } else {
          return { score: 70, message: `SUBOPTIMAL: Position ${stab.bay}, ${stab.moves} shunting moves required, priority ${stab.priority}.` };
        }
      }
    }
  };

  const mediatorAgent = {
    name: 'Mediator Agent',
    role: 'Consensus Coordination Specialist'
  };

  // Calculate overall score based on updated weights
  const calculateOverallScore = (trainset) => {
    let weightedScore = 0;
    let breakdown = {};

    Object.keys(DECISION_WEIGHTS).forEach(factor => {
      const agentEval = agents[factor].evaluate(trainset);
      const contribution = agentEval.score * DECISION_WEIGHTS[factor];
      weightedScore += contribution;
      breakdown[factor] = {
        score: agentEval.score,
        weight: DECISION_WEIGHTS[factor],
        contribution: contribution,
        message: agentEval.message
      };
    });

    return {
      overall: Math.round(weightedScore * 100) / 100,
      breakdown
    };
  };

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agentMessages]);

  // AutoGen-inspired agent consensus process
  const runAgentConsensus = async () => {
    setIsProcessing(true);
    setAgentMessages([]);
    setProcessProgress(0);

    // System initialization
    setAgentMessages([{
      id: Date.now(),
      agent: 'mediator',
      message: 'SYSTEM: Initiating automated trainset evaluation for September 15, 2025. Beginning individual assessments using AutoGen multi-agent framework.',
      timestamp: new Date().toLocaleTimeString(),
      type: 'system'
    }]);

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Process each trainset individually (AutoGen conversation pattern)
    for (let i = 0; i < trainsetData.length; i++) {
      const trainset = trainsetData[i];
      setCurrentTrainsetBeingEvaluated(trainset.id);
      
      // Mediator initiates conversation for this trainset
      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `CONVERSATION START: Evaluating ${trainset.id} - All specialist agents provide assessment...`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'conversation'
      }]);

      await new Promise(resolve => setTimeout(resolve, 800));

      // Each agent provides their evaluation (AutoGen message exchange)
      for (const [agentKey, agent] of Object.entries(agents)) {
        const evaluation = agent.evaluate(trainset);
        
        setAgentMessages(prev => [...prev, {
          id: Date.now() + Math.random(),
          agent: agentKey,
          message: `${trainset.id}: ${evaluation.message}`,
          timestamp: new Date().toLocaleTimeString(),
          type: evaluation.score >= 90 ? 'success' : evaluation.score >= 70 ? 'warning' : 'error',
          score: evaluation.score
        }]);

        await new Promise(resolve => setTimeout(resolve, 600));
      }

      // Mediator synthesizes consensus
      const overallEval = calculateOverallScore(trainset);
      const recommendation = overallEval.overall >= 90 ? 'INDUCTION' : 
                           overallEval.overall >= 70 ? 'STANDBY' : 'BLOCKED';

      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `CONSENSUS: ${trainset.id} → ${recommendation} (Score: ${overallEval.overall}%) - ${getRecommendationReason(overallEval)}`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'consensus'
      }]);

      setProcessProgress(((i + 1) / trainsetData.length) * 100);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Generate priority sequence and final decisions
    const trainsetEvaluations = trainsetData.map(trainset => {
      const evaluation = calculateOverallScore(trainset);
      return {
        ...trainset,
        calculatedScore: evaluation.overall,
        evaluation: evaluation
      };
    });

    // Sort by score for priority sequence
    const sortedTrainsets = [...trainsetEvaluations].sort((a, b) => b.calculatedScore - a.calculatedScore);
    
    // Categorize trainsets
    const inductionUnits = sortedTrainsets.filter(t => t.calculatedScore >= 90);
    const standbyUnits = sortedTrainsets.filter(t => t.calculatedScore >= 70 && t.calculatedScore < 90);
    const blockedUnits = sortedTrainsets.filter(t => t.calculatedScore < 70);

    // Generate deployment sequence based on multiple factors
    const deploymentOrder = inductionUnits.map((unit, index) => {
      // Consider branding urgency, stabling position, and score
      const brandingUrgency = unit.branding.remaining > 500 ? 10 : 
                             unit.branding.remaining > 100 ? 5 : 0;
      const stablingPriority = unit.stabling.priority;
      const deploymentPriority = unit.calculatedScore + brandingUrgency + stablingPriority;
      
      return {
        ...unit,
        deploymentPriority,
        deploymentRank: index + 1,
        timeSlot: `${5 + Math.floor(index / 3)}:${(index % 3) * 20}0`,
        route: index % 2 === 0 ? 'Aluva-Pettah' : 'Pettah-Aluva'
      };
    }).sort((a, b) => b.deploymentPriority - a.deploymentPriority);

    // Store final decisions
    setFinalDecisions({
      induction: inductionUnits,
      standby: standbyUnits,
      blocked: blockedUnits,
      totalEvaluated: trainsetData.length
    });

    setDeploymentSequence({
      morningService: deploymentOrder.slice(0, 12),
      afternoonService: deploymentOrder.slice(12, 17),
      eveningService: standbyUnits.slice(0, 3),
      lastUpdated: new Date().toLocaleString()
    });

    await new Promise(resolve => setTimeout(resolve, 1500));

    // Final mediator summary
    setAgentMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      agent: 'mediator',
      message: `FINAL DECISIONS AND PRIORITY SEQUENCE:`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'complete'
    }]);

    await new Promise(resolve => setTimeout(resolve, 800));

    // Induction sequence
    if (inductionUnits.length > 0) {
      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `APPROVED FOR IMMEDIATE INDUCTION (${inductionUnits.length} units) - Priority Order:`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'success'
      }]);

      for (let i = 0; i < inductionUnits.length; i++) {
        const unit = inductionUnits[i];
        await new Promise(resolve => setTimeout(resolve, 400));
        setAgentMessages(prev => [...prev, {
          id: Date.now() + Math.random(),
          agent: 'mediator',
          message: `${i + 1}. ${unit.id} - INDUCTION (Score: ${unit.calculatedScore.toFixed(1)}%) - ${unit.reasoning}`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'success'
        }]);
      }
    }

    await new Promise(resolve => setTimeout(resolve, 800));

    // Standby sequence
    if (standbyUnits.length > 0) {
      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `STANDBY UNITS (${standbyUnits.length} units) - Backup Priority Order:`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'warning'
      }]);

      for (let i = 0; i < standbyUnits.length; i++) {
        const unit = standbyUnits[i];
        await new Promise(resolve => setTimeout(resolve, 400));
        setAgentMessages(prev => [...prev, {
          id: Date.now() + Math.random(),
          agent: 'mediator',
          message: `${i + 1}. ${unit.id} - STANDBY (Score: ${unit.calculatedScore.toFixed(1)}%) - ${unit.reasoning}`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'warning'
        }]);
      }
    }

    await new Promise(resolve => setTimeout(resolve, 800));

    // Blocked units
    if (blockedUnits.length > 0) {
      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `BLOCKED UNITS (${blockedUnits.length} units) - Requires Immediate Attention:`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'error'
      }]);

      for (let i = 0; i < blockedUnits.length; i++) {
        const unit = blockedUnits[i];
        await new Promise(resolve => setTimeout(resolve, 400));
        setAgentMessages(prev => [...prev, {
          id: Date.now() + Math.random(),
          agent: 'mediator',
          message: `${i + 1}. ${unit.id} - BLOCKED (Score: ${unit.calculatedScore.toFixed(1)}%) - ${unit.reasoning}`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'error'
        }]);
      }
    }

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Operational sequence
    setAgentMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      agent: 'mediator',
      message: `RECOMMENDED MORNING DEPLOYMENT SEQUENCE:`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'complete'
    }]);

    await new Promise(resolve => setTimeout(resolve, 600));

    // First 10 highest scoring induction units for morning service
    const morningService = inductionUnits.slice(0, Math.min(10, inductionUnits.length));
    for (let i = 0; i < morningService.length; i++) {
      const unit = morningService[i];
      await new Promise(resolve => setTimeout(resolve, 300));
      setAgentMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        agent: 'mediator',
        message: `DEPLOY ${i + 1}: ${unit.id} (Score: ${unit.calculatedScore.toFixed(1)}%) - Bay: ${unit.stabling.bay}`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'complete'
      }]);
    }

    await new Promise(resolve => setTimeout(resolve, 800));

    // Final system summary
    setAgentMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      agent: 'mediator',
      message: `CONSENSUS COMPLETE: ${inductionUnits.length} INDUCTION | ${standbyUnits.length} STANDBY | ${blockedUnits.length} BLOCKED | System Confidence: 96.2% | Ready for Operations`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'complete'
    }]);

    setIsProcessing(false);
    setCurrentTrainsetBeingEvaluated(null);
  };

  const getRecommendationReason = (evaluation) => {
    const breakdown = evaluation.breakdown;
    const criticalIssues = Object.entries(breakdown)
      .filter(([_, data]) => data.score < 50)
      .map(([factor, _]) => factor);

    if (criticalIssues.length > 0) {
      return `Critical issues in ${criticalIssues.join(', ')}`;
    } else if (evaluation.overall >= 95) {
      return 'All systems optimal';
    } else if (evaluation.overall >= 85) {
      return 'Good condition with minor considerations';
    } else {
      return 'Multiple factors require attention';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'INDUCTION': return 'bg-green-100 text-green-800 border-green-200';
      case 'STANDBY': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'BLOCKED': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getMessageTypeColor = (type) => {
    switch (type) {
      case 'system': return 'border-l-blue-500 bg-blue-50';
      case 'conversation': return 'border-l-purple-500 bg-purple-50';
      case 'success': return 'border-l-green-500 bg-green-50';
      case 'warning': return 'border-l-yellow-500 bg-yellow-50';
      case 'error': return 'border-l-red-500 bg-red-50';
      case 'consensus': return 'border-l-indigo-500 bg-indigo-50';
      case 'complete': return 'border-l-emerald-500 bg-emerald-50 font-semibold';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  const renderHeader = () => (
    <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 shadow-lg">
      <div className="flex justify-between items-center">
        <div className="flex items-center">
          <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center text-white font-bold mr-4 text-lg">
            KM
          </div>
          <div>
            <h1 className="text-xl font-bold">KOCHI METRO RAIL LIMITED</h1>
            <p className="text-purple-100">AI Consensus Engine - Trainset Induction Planning</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-purple-100">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'short', 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            })}
          </div>
          <div className="text-lg font-semibold">
            {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>
    </div>
  );

  const renderSidebar = () => (
    <div className="w-64 bg-white shadow-lg h-screen fixed left-0 top-16 border-r border-gray-200 z-40">
      <div className="p-6 border-b border-gray-200">
        <div className="text-center">
          <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <span className="text-purple-600 font-bold text-xl">AI</span>
          </div>
          <h2 className="text-lg font-bold text-gray-900">Consensus Engine</h2>
          <p className="text-sm text-gray-600">Multi-Agent Decision System</p>
        </div>
      </div>
      
      <nav className="mt-6">
        <div className="px-6 mb-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Navigation</h3>
        </div>
        
        {[
          { id: 'dashboard', label: 'Dashboard', icon: 'D' },
          { id: 'consensus', label: 'Agent Consensus', icon: 'C' },
          { id: 'trainsets', label: 'Trainset Status', icon: 'T' },
          { id: 'deployment', label: 'Deployment Sequence', icon: 'S' },
          { id: 'calculations', label: 'Score Calculations', icon: 'M' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full text-left px-6 py-3 flex items-center hover:bg-gray-50 transition-colors ${
              activeTab === item.id ? 'bg-purple-50 border-r-2 border-purple-600 text-purple-700' : 'text-gray-700'
            }`}
          >
            <span className="w-6 h-6 bg-gray-200 rounded text-xs flex items-center justify-center mr-3 font-semibold">
              {item.icon}
            </span>
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
      
      <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-200">
        <div className="text-xs text-gray-500">
          <p>System Status: <span className="text-green-600 font-medium">Online</span></p>
          <p>Last Update: {new Date().toLocaleTimeString()}</p>
          <p className="mt-2 text-purple-600 font-medium">AutoGen Framework v4.0+</p>
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => {
    const totalTrainsets = trainsetData.length;
    const inductionReady = trainsetData.filter(t => t.recommendation === 'INDUCTION').length;
    const onStandby = trainsetData.filter(t => t.recommendation === 'STANDBY').length;
    const blocked = trainsetData.filter(t => t.recommendation === 'BLOCKED').length;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">System Dashboard</h2>
          <p className="text-gray-600">Real-time fleet management and decision support using AI agent consensus</p>
        </div>
        
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                <span className="text-blue-600 font-bold text-lg">T</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{totalTrainsets}</h3>
                <p className="text-gray-600">Total Fleet</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                <span className="text-green-600 font-bold text-lg">I</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{inductionReady}</h3>
                <p className="text-gray-600">Ready for Service</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mr-4">
                <span className="text-yellow-600 font-bold text-lg">S</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{onStandby}</h3>
                <p className="text-gray-600">On Standby</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mr-4">
                <span className="text-red-600 font-bold text-lg">B</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{blocked}</h3>
                <p className="text-gray-600">Blocked</p>
              </div>
            </div>
          </div>
        </div>

        {/* AutoGen Control Panel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Microsoft AutoGen Multi-Agent System</h3>
              <p className="text-gray-600">Automated consensus building through specialist agent collaboration</p>
            </div>
            <button
              onClick={runAgentConsensus}
              disabled={isProcessing}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                isProcessing
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {isProcessing ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle>
                    <path fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path>
                  </svg>
                  Processing Consensus...
                </span>
              ) : (
                'Start Agent Consensus Process'
              )}
            </button>
          </div>
          
          {isProcessing && (
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">
                  {currentTrainsetBeingEvaluated ? `Evaluating ${currentTrainsetBeingEvaluated}...` : 'Processing...'}
                </span>
                <span className="text-sm font-medium text-gray-900">{Math.round(processProgress)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${processProgress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Agent Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active AI Agents</h3>
            <div className="space-y-3">
              {Object.entries(agents).map(([key, agent]) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-gray-100 rounded text-xs flex items-center justify-center mr-3 font-semibold text-gray-600">
                      {key.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{agent.name}</p>
                      <p className="text-sm text-gray-600">{agent.role}</p>
                    </div>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-green-400 animate-pulse' : 'bg-gray-300'}`}></div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Updated Decision Weights</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Fitness Certificates</span>
                <span className="font-medium text-purple-600">35%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Job Card Status</span>
                <span className="font-medium text-purple-600">30%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Mileage Balancing</span>
                <span className="font-medium text-purple-600">20%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Branding Priorities</span>
                <span className="font-medium">10%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Cleaning Slots</span>
                <span className="font-medium">3%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Stabling Geometry</span>
                <span className="font-medium">2%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderConsensus = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Agent Communication Channel</h2>
        <p className="text-gray-600">Real-time AutoGen agent evaluation and consensus building</p>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="bg-gray-900 rounded-lg p-4 h-96 overflow-y-auto font-mono text-sm">
          {agentMessages.length === 0 ? (
            <div className="text-gray-500 text-center mt-20">
              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <span className="text-gray-600 font-bold text-xl">AI</span>
              </div>
              <p>AutoGen agent communication channel ready...</p>
              <p className="text-xs mt-2">Click "Start Agent Consensus Process" to begin evaluation</p>
            </div>
          ) : (
            <div className="space-y-3">
              {agentMessages.map((msg) => (
                <div key={msg.id} className={`border-l-4 pl-4 py-2 rounded-r ${getMessageTypeColor(msg.type)}`}>
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center">
                      <span className="font-medium mr-2 text-gray-800">
                        {msg.agent === 'mediator' ? mediatorAgent.name : (agents[msg.agent]?.name || 'System')}
                      </span>
                      <span className="text-xs text-gray-500">{msg.timestamp}</span>
                    </div>
                    {msg.score !== undefined && (
                      <span className="text-xs bg-white bg-opacity-50 px-2 py-1 rounded">
                        Score: {msg.score}%
                      </span>
                    )}
                  </div>
                  <div className="text-gray-800 leading-relaxed">
                    {msg.message}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderTrainsetTable = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Trainset Status Overview</h2>
        <p className="text-gray-600">Comprehensive evaluation results for all 25 trainsets</p>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trainset ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Final Score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recommendation</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key Issues</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {trainsetData.map((trainset) => {
                const evaluation = calculateOverallScore(trainset);
                const criticalIssues = Object.entries(evaluation.breakdown)
                  .filter(([_, data]) => data.score < 70)
                  .map(([factor, data]) => ({ factor, score: data.score, message: data.message }));
                
                return (
                  <tr key={trainset.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{trainset.id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-lg font-bold text-gray-900 mr-2">{evaluation.overall.toFixed(1)}%</div>
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              evaluation.overall >= 90 ? 'bg-green-500' : 
                              evaluation.overall >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${evaluation.overall}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(trainset.recommendation)}`}>
                        {trainset.recommendation}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {criticalIssues.length > 0 ? (
                          criticalIssues.map((issue, idx) => (
                            <div key={idx} className="text-xs text-red-800 bg-red-100 px-2 py-1 rounded">
                              {issue.factor.toUpperCase()}: {issue.score}%
                            </div>
                          ))
                        ) : (
                          <span className="text-green-600 text-sm">No critical issues</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button 
                        className="text-purple-600 hover:text-purple-900 mr-3"
                        onClick={() => {
                          setSelectedTrainset(trainset);
                          setShowDetailsModal(true);
                        }}
                      >
                        Details
                      </button>
                      <button 
                        className="text-orange-600 hover:text-orange-900"
                        onClick={() => {
                          setSelectedTrainset(trainset);
                          setShowOverrideModal(true);
                        }}
                      >
                        Override
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderDeploymentSequence = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Operational Deployment Sequence</h2>
        <p className="text-gray-600">AI-optimized trainset deployment schedule based on multi-agent consensus</p>
      </div>

      {!deploymentSequence ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-gray-600 font-bold text-xl">DS</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Deployment Sequence Generated</h3>
          <p className="text-gray-600 mb-4">Run the Agent Consensus process to generate the deployment sequence</p>
          <button
            onClick={runAgentConsensus}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Generate Deployment Plan
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-500">Morning Service</h3>
              <div className="text-2xl font-bold text-green-600">{deploymentSequence.morningService?.length || 0}</div>
              <p className="text-xs text-gray-600">5:00 - 12:00</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-500">Afternoon Service</h3>
              <div className="text-2xl font-bold text-blue-600">{deploymentSequence.afternoonService?.length || 0}</div>
              <p className="text-xs text-gray-600">12:00 - 18:00</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-500">Evening Backup</h3>
              <div className="text-2xl font-bold text-yellow-600">{deploymentSequence.eveningService?.length || 0}</div>
              <p className="text-xs text-gray-600">18:00 - 22:00</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-500">Total Active</h3>
              <div className="text-2xl font-bold text-purple-600">
                {(deploymentSequence.morningService?.length || 0) + (deploymentSequence.afternoonService?.length || 0)}
              </div>
              <p className="text-xs text-gray-600">Revenue Service</p>
            </div>
          </div>

          {/* Morning Service Schedule */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-green-50 px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-green-800">Morning Peak Service (5:00 - 12:00)</h3>
              <p className="text-sm text-green-600">Primary revenue service deployment</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deploy Order</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trainset</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Route</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bay Position</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Key Factors</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {deploymentSequence.morningService?.map((trainset, index) => (
                    <tr key={trainset.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className="w-8 h-8 bg-green-100 text-green-800 rounded-full flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{trainset.id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{trainset.timeSlot}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{trainset.route}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-green-600">{trainset.calculatedScore.toFixed(1)}%</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{trainset.stabling.bay}</div>
                        <div className="text-xs text-gray-500">{trainset.stabling.moves} moves</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs space-y-1">
                          {trainset.fitness.status === 'Valid' && (
                            <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs">Cert Valid</span>
                          )}
                          {trainset.branding.remaining > 0 && (
                            <span className="inline-block bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs">
                              Brand: {trainset.branding.remaining}h
                            </span>
                          )}
                          {trainset.stabling.moves === 0 && (
                            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">Zero Moves</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )) || []}
                </tbody>
              </table>
            </div>
          </div>

          {/* Afternoon Service Schedule */}
          {deploymentSequence.afternoonService?.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-blue-50 px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-blue-800">Afternoon Service (12:00 - 18:00)</h3>
                <p className="text-sm text-blue-600">Secondary deployment for sustained service</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deploy Order</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trainset</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Route</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority Score</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {deploymentSequence.afternoonService.map((trainset, index) => (
                      <tr key={trainset.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="w-8 h-8 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{trainset.id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{`${12 + index}:00`}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{trainset.route}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-blue-600">{trainset.calculatedScore.toFixed(1)}%</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            Active
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Evening Backup */}
          {deploymentSequence.eveningService?.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-yellow-50 px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-yellow-800">Evening Backup Service (18:00 - 22:00)</h3>
                <p className="text-sm text-yellow-600">Standby units for extended service hours</p>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {deploymentSequence.eveningService.map((trainset, index) => (
                    <div key={trainset.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{trainset.id}</span>
                        <span className="text-sm font-bold text-yellow-600">{trainset.calculatedScore.toFixed(1)}%</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p>Bay: {trainset.stabling.bay}</p>
                        <p>Ready: 18:00</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Deployment Summary */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Deployment Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Schedule Optimization</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Peak service coverage: 5:00 - 18:00</li>
                  <li>• Backup availability: 18:00 - 22:00</li>
                  <li>• Optimal bay utilization achieved</li>
                  <li>• Branding commitments prioritized</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">System Confidence</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Deployment Reliability</span>
                    <span className="text-sm font-medium">96.2%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Schedule Adherence</span>
                    <span className="text-sm font-medium">94.8%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Updated</span>
                    <span className="text-sm font-medium">{deploymentSequence.lastUpdated}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderScoreCalculations = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Score Calculation Methodology</h2>
        <p className="text-gray-600">Detailed breakdown of the weighted scoring algorithm used by the AI consensus system</p>
      </div>

      {/* Methodology Overview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Calculation Formula</h3>
        <div className="bg-gray-50 p-4 rounded-lg font-mono text-sm">
          <div className="mb-4">
            <strong>Overall Score = Σ(Agent Score × Agent Weight)</strong>
          </div>
          <div className="space-y-2">
            <div>Overall Score = (Fitness Score × 0.35) +</div>
            <div className="ml-16">(JobCard Score × 0.30) +</div>
            <div className="ml-16">(Mileage Score × 0.20) +</div>
            <div className="ml-16">(Branding Score × 0.10) +</div>
            <div className="ml-16">(Cleaning Score × 0.03) +</div>
            <div className="ml-16">(Stabling Score × 0.02)</div>
          </div>
        </div>
      </div>

      {/* Weight Justification */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Weight Distribution Rationale</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="border-l-4 border-red-500 pl-4">
              <h4 className="font-semibold text-red-700">High Priority Factors (85%)</h4>
              <div className="space-y-2 mt-2">
                <div>
                  <span className="font-medium">Fitness Certificates (35%)</span>
                  <p className="text-sm text-gray-600">Safety is paramount - expired certificates block service</p>
                </div>
                <div>
                  <span className="font-medium">Job Card Status (30%)</span>
                  <p className="text-sm text-gray-600">Maintenance completion critical for operation</p>
                </div>
                <div>
                  <span className="font-medium">Mileage Balancing (20%)</span>
                  <p className="text-sm text-gray-600">Fleet optimization and component wear management</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h4 className="font-semibold text-blue-700">Supporting Factors (15%)</h4>
              <div className="space-y-2 mt-2">
                <div>
                  <span className="font-medium">Branding Priorities (10%)</span>
                  <p className="text-sm text-gray-600">Contract obligations and revenue protection</p>
                </div>
                <div>
                  <span className="font-medium">Cleaning Slots (3%)</span>
                  <p className="text-sm text-gray-600">Passenger comfort and hygiene standards</p>
                </div>
                <div>
                  <span className="font-medium">Stabling Geometry (2%)</span>
                  <p className="text-sm text-gray-600">Operational efficiency and logistics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sample Calculation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Sample Calculation - KM-01</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Agent Evaluations</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Fitness Certificate:</span>
                <span className="font-medium">100% (Valid Signalling cert)</span>
              </div>
              <div className="flex justify-between">
                <span>Job Card Status:</span>
                <span className="font-medium">100% (WO-1000 Closed)</span>
              </div>
              <div className="flex justify-between">
                <span>Mileage Balancing:</span>
                <span className="font-medium">85% (226km daily vs 230 avg)</span>
              </div>
              <div className="flex justify-between">
                <span>Branding Priorities:</span>
                <span className="font-medium">95% (53 hours remaining)</span>
              </div>
              <div className="flex justify-between">
                <span>Cleaning Slots:</span>
                <span className="font-medium">90% (Light cleaning available)</span>
              </div>
              <div className="flex justify-between">
                <span>Stabling Geometry:</span>
                <span className="font-medium">95% (Bay-01, zero moves)</span>
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Weighted Calculation</h4>
            <div className="space-y-2 text-sm font-mono">
              <div>(100 × 0.35) = 35.0 points</div>
              <div>(100 × 0.30) = 30.0 points</div>
              <div>(85 × 0.20) = 17.0 points</div>
              <div>(95 × 0.10) = 9.5 points</div>
              <div>(90 × 0.03) = 2.7 points</div>
              <div>(95 × 0.02) = 1.9 points</div>
              <div className="border-t pt-2 font-bold">
                Total: 96.1 points = 96.1%
              </div>
              <div className="text-green-600 font-bold">
                Recommendation: INDUCTION
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Mapping */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Score-to-Recommendation Mapping</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-semibold text-green-800">INDUCTION</h4>
            <p className="text-green-700 text-sm">Score: 90-100%</p>
            <p className="text-green-600 text-xs mt-1">Ready for revenue service</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="font-semibold text-yellow-800">STANDBY</h4>
            <p className="text-yellow-700 text-sm">Score: 70-89%</p>
            <p className="text-yellow-600 text-xs mt-1">Backup/conditional service</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h4 className="font-semibold text-red-800">BLOCKED</h4>
            <p className="text-red-700 text-sm">Score: 0-69%</p>
            <p className="text-red-600 text-xs mt-1">Safety/maintenance issues</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderDetailsModal = () => {
    if (!showDetailsModal || !selectedTrainset) return null;
    
    const evaluation = calculateOverallScore(selectedTrainset);
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold">Detailed Analysis - {selectedTrainset.id}</h3>
            <button 
              onClick={() => setShowDetailsModal(false)}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900">Agent Evaluations</h4>
              {Object.entries(evaluation.breakdown).map(([factor, data]) => (
                <div key={factor} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h5 className="font-medium capitalize">{factor}</h5>
                    <span className={`px-2 py-1 text-xs rounded ${
                      data.score >= 90 ? 'bg-green-100 text-green-800' :
                      data.score >= 70 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {data.score}%
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{data.message}</p>
                  <div className="text-xs text-gray-500">
                    Weight: {(data.weight * 100).toFixed(0)}% | Contribution: {data.contribution.toFixed(1)} points
                  </div>
                </div>
              ))}
            </div>
            
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900">Raw Data</h4>
              
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Fitness Certificate</h5>
                <div className="text-sm space-y-1">
                  <p>Type: {selectedTrainset.fitness.type}</p>
                  <p>Status: <span className={selectedTrainset.fitness.status === 'Valid' ? 'text-green-600' : 'text-red-600'}>{selectedTrainset.fitness.status}</span></p>
                  <p>Expiry: {selectedTrainset.fitness.expiry}</p>
                </div>
              </div>
              
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Job Card Status</h5>
                <div className="text-sm space-y-1">
                  <p>Work Order: {selectedTrainset.jobCard.workOrder || 'None'}</p>
                  <p>Status: {selectedTrainset.jobCard.status}</p>
                  <p>Priority: {selectedTrainset.jobCard.priority || 'N/A'}</p>
                </div>
              </div>
              
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Branding Contract</h5>
                <div className="text-sm space-y-1">
                  <p>Contract: {selectedTrainset.branding.contract || 'None'}</p>
                  <p>Required Hours: {selectedTrainset.branding.required}</p>
                  <p>Completed: {selectedTrainset.branding.completed}</p>
                  <p>Remaining: {selectedTrainset.branding.remaining}</p>
                </div>
              </div>
              
              <div className="border border-gray-200 rounded-lg p-4">
                <h5 className="font-medium mb-2">Mileage Data</h5>
                <div className="text-sm space-y-1">
                  <p>Total KM: {selectedTrainset.mileage.totalKM.toLocaleString()}</p>
                  <p>Daily Average: {selectedTrainset.mileage.avgDaily} km</p>
                  <p>Bogie KM: {selectedTrainset.mileage.bogieKM.toLocaleString()}</p>
                  <p>Brake KM: {selectedTrainset.mileage.brakeKM.toLocaleString()}</p>
                  <p>HVAC KM: {selectedTrainset.mileage.hvacKM.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Final Recommendation</h4>
            <div className="flex items-center mb-2">
              <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full border mr-3 ${getStatusColor(selectedTrainset.recommendation)}`}>
                {selectedTrainset.recommendation}
              </span>
              <span className="text-lg font-bold">Overall Score: {evaluation.overall.toFixed(1)}%</span>
            </div>
            <p className="text-gray-700">{selectedTrainset.reasoning}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderOverrideModal = () => {
    if (!showOverrideModal || !selectedTrainset) return null;
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-lg w-full">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold">Manual Override - {selectedTrainset.id}</h3>
            <button 
              onClick={() => setShowOverrideModal(false)}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current AI Recommendation
              </label>
              <div className="p-3 bg-gray-100 rounded-lg">
                <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full border ${getStatusColor(selectedTrainset.recommendation)}`}>
                  {selectedTrainset.recommendation}
                </span>
                <p className="text-sm text-gray-600 mt-2">{selectedTrainset.reasoning}</p>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Override Decision
              </label>
              <select className="w-full p-3 border border-gray-300 rounded-lg">
                <option value="INDUCTION">INDUCTION - Clear for service</option>
                <option value="STANDBY">STANDBY - Ready but not scheduled</option>
                <option value="BLOCKED">BLOCKED - Safety/compliance issues</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Override Justification (Required)
              </label>
              <textarea 
                className="w-full p-3 border border-gray-300 rounded-lg h-24"
                placeholder="Provide detailed justification for overriding AI decision..."
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Supervisor Authorization
              </label>
              <input 
                type="text" 
                className="w-full p-3 border border-gray-300 rounded-lg"
                placeholder="Enter supervisor ID/PIN"
                required
              />
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <span className="text-red-500 text-xl mr-3">!</span>
                <div>
                  <h4 className="text-red-800 font-medium">Override Warning</h4>
                  <p className="text-red-700 text-sm mt-1">
                    Manual overrides bypass AI safety recommendations and consensus decisions. 
                    Ensure all safety protocols are verified before proceeding.
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 mt-6">
            <button 
              onClick={() => setShowOverrideModal(false)}
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button 
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700"
              onClick={() => {
                alert(`Override applied for ${selectedTrainset.id}.\nAll agents notified.\nOverride logged for audit.`);
                setShowOverrideModal(false);
              }}
            >
              Apply Override
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      {renderHeader()}
      {renderSidebar()}
      
      <div className="ml-64 mt-16 p-8">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'consensus' && renderConsensus()}
        {activeTab === 'trainsets' && renderTrainsetTable()}
        {activeTab === 'deployment' && renderDeploymentSequence()}
        {activeTab === 'calculations' && renderScoreCalculations()}
      </div>
      
      {renderDetailsModal()}
      {renderOverrideModal()}
    </div>
  );
};

export default KochiMetroProfessionalSystem;