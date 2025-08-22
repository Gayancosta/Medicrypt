const HospitalRegistry = artifacts.require("HospitalRegistry");
const PatientRegistry = artifacts.require("PatientRegistry");
const DoctorRegistry = artifacts.require("DoctorRegistry");
const InsuranceRegistry = artifacts.require("InsuranceRegistry");
const LaboratoryRegistry = artifacts.require("LaboratoryRegistry");
const ResearcherRegistry = artifacts.require("ResearcherRegistry");
const AccessControl = artifacts.require("AccessControl");
const AppointmentAccessControl = artifacts.require("AppointmentManager");
const DoctorHospital = artifacts.require("DoctorHospital");
const LabTest = artifacts.require("LabTest");
const PatientInsurance = artifacts.require("PatientInsurance");
const PrescriptionResearch = artifacts.require("PrescriptionResearch");

module.exports = async function (deployer, network, accounts) {
  // deployer.deploy(HospitalRegistry);
  // deployer.deploy(PatientRegistry);
  // deployer.deploy(DoctorRegistry);
  // deployer.deploy(InsuranceRegistry);
  // deployer.deploy(LaboratoryRegistry);
  // deployer.deploy(ResearcherRegistry);
  // deployer.deploy(AccessControl);
  // deployer.deploy(AppointmentAccessControl);
  // deployer.deploy(DoctorHospital);
  // Deploy LabTest
  // await deployer.deploy(LabTest);
  // const labTest = await LabTest.deployed();
  // //Deploy PatientInsurance
  // const insuranceCompany = accounts[0]; // first account acts as insurance company
  // await deployer.deploy(PatientInsurance, { from: insuranceCompany });
  // const patientInsurance = await PatientInsurance.deployed();
  // //  Link LabTest contract with PatientInsurance
  // await patientInsurance.setLabTestContract(labTest.address, {
  //   from: insuranceCompany,
  // });
  // console.log("✅ LabTest deployed at:", labTest.address);
  // console.log("✅ PatientInsurance deployed at:", patientInsurance.address);
  // console.log("✅ LabTest contract linked to PatientInsurance");

  // Deploy PrescriptionResearch
  deployer.deploy(PrescriptionResearch, []);
};
