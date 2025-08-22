# MediCrypt - Blockchain-Powered Healthcare Data Management System  

## 📌 Overview  
MediCrypt is a **blockchain-powered healthcare data management system** that ensures secure, decentralized, and privacy-preserving medical data storage and access.  
It uses:  
- **Angular** for the frontend  
- **Ethereum (Truffle + Ganache CLI)** for blockchain contracts  
- **Storj** for decentralized encrypted medical data storage  

---

## 🚀 Features  
- 🔐 **Blockchain Security** – Immutable and tamper-proof access control.  
- 🧑‍⚕️ **Patient–Doctor Interaction** – Secure management of prescriptions and diagnoses.  
- 🧪 **Researcher Portal** – Query anonymized health datasets.  
- 📂 **Storj Integration** – Encrypted decentralized storage for reports.  
- 🌍 **Angular Frontend** – Intuitive web interface.  

---

## 🏗️ Tech Stack  
- **Frontend:** Angular (TypeScript, Angular CLI)  
- **Blockchain:** Ethereum (Solidity, Truffle, Ganache CLI)  
- **Web3 Integration:** Web3.js / Ethers.js  
- **Storage:** Storj Decentralized Cloud  
- **Optional:** MongoDB / Firebase (for off-chain indexing)  

---

## ⚙️ Installation & Setup  

### 1️⃣ Prerequisites  
- [Node.js](https://nodejs.org/) (>= 16.x)  
- [Angular CLI](https://angular.io/cli)  
- [Truffle](https://trufflesuite.com/)  
- [Ganache CLI](https://github.com/trufflesuite/ganache) (`npm install -g ganache`)  
- [MetaMask](https://metamask.io/)  
- [Storj Account](https://www.storj.io/) + API credentials  

---

### 2️⃣ Clone Repository  
```bash
git clone https://github.com/your-username/medicrypt.git
cd medicrypt
```  

---

### 3️⃣ Start Local Blockchain (Ganache CLI)  
Run Ganache from the **blockchain folder**:  

```bash
cd blockchain
ganache --db ./ganache-data   --mnemonic "test test test test test test test test test test test junk"   --defaultBalanceEther 1000000000   --chain.chainId 1337   --miner.blockGasLimit 12000000
```  

✅ This will start a local Ethereum test blockchain with pre-funded accounts.  

---

### 4️⃣ Deploy Smart Contracts  

Compile and migrate contracts:  
```bash
cd blockchain
truffle compile
truffle migrate --network development
```  

🔄 **Important:**  
Whenever you modify contracts, re-deploy with:  
```bash
truffle migrate --network development --reset
```  

---

### 5️⃣ Contract Deployment Script (`2_deploy_contracts.js`)  

The `2_deploy_contracts.js` file defines how each smart contract is deployed.  

Example deployment file:  

```js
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
  // Example deployment sequence (uncomment as required)

  // await deployer.deploy(HospitalRegistry);
  // await deployer.deploy(PatientRegistry);
  // await deployer.deploy(DoctorRegistry);
  // await deployer.deploy(InsuranceRegistry);
  // await deployer.deploy(LaboratoryRegistry);
  // await deployer.deploy(ResearcherRegistry);
  // await deployer.deploy(AccessControl);
  // await deployer.deploy(AppointmentAccessControl);
  // await deployer.deploy(DoctorHospital);

  // Deploy LabTest
  // await deployer.deploy(LabTest);
  // const labTest = await LabTest.deployed();

  // Deploy PatientInsurance
  // const insuranceCompany = accounts[0]; 
  // await deployer.deploy(PatientInsurance, { from: insuranceCompany });
  // const patientInsurance = await PatientInsurance.deployed();

  // Link LabTest with PatientInsurance
  // await patientInsurance.setLabTestContract(labTest.address, { from: insuranceCompany });

  // Deploy PrescriptionResearch
  deployer.deploy(PrescriptionResearch, []);
};
```  

📌 **Usage:** Uncomment the contracts you want to deploy, then run `truffle migrate --reset`.  

---

### 6️⃣ Configure MetaMask  
To connect MetaMask to Ganache:  

1. Open MetaMask → **Add Network Manually**.  
2. Fill in:  
   - **Network Name:** Ganache Local  
   - **New RPC URL:** http://127.0.0.1:8545  
   - **Chain ID:** 1337  
   - **Currency Symbol:** ETH  
3. Import private keys from Ganache terminal output.  

✅ Now MetaMask is connected to your blockchain.  

---

### 7️⃣ Update Contract Addresses in Frontend  

After deployment, copy the generated contract addresses into `frontend/src/environments/environment.ts`:  

```ts
export const environment = {
  production: false,
  hospitalContractAddress: '0x90c84237fDdf091b1E63f369AF122EB46000bc70',
  patientContractAddress: '0x3D63c50AD04DD5aE394CAB562b7691DD5de7CF6f',
  doctorContractAddress: '0x103A3b128991781EE2c8db0454cA99d67b257923',
  insuranceContractAddress: '0xBbc18b580256A82dC0F9A86152b8B22E7C1C8005',
  laboratoryContractAddress: '0xB9d9e972100a1dD01cd441774b45b5821e136043',
  researcherContractAddress: '0x707531c9999AaeF9232C8FEfBA31FBa4cB78d84a',
  accessControlContractAddress: '0x2538a10b7fFb1B78c890c870FC152b10be121f04',
  appointmentControlContractAddress: '0x24432a08869578aAf4d1eadA12e1e78f171b1a2b',
  doctorHospitalContractAddress: '0xdB05A386810c809aD5a77422eb189D36c7f24402',
  labTestContractAddress: '0xbf2ad38fd09F37f50f723E35dd84EEa1C282c5C9',
  insuranceClaimsContractAddress: '0xF66CfDf074D2FFD6A4037be3A669Ed04380Aef2B',
  prescriptionResearch: '0x20d7B364E8Ed1F4260b5B90C41c2deC3C1F6D367',

  web3StorageApiKey: 'YOUR_WEB3_STORAGE_API_KEY',
};
```  

⚠️ Every time you **redeploy contracts**, update these addresses.  

---

### 8️⃣ Run Angular Frontend  
```bash
cd frontend
npm install
ng serve
```  
Visit **http://localhost:4200** to access MediCrypt.  

---

### 9️⃣ Configure Storj  
1. Sign up at [Storj.io](https://www.storj.io/).  
2. Generate **API Key** and **Access Grant**.  
3. Add credentials inside `frontend/src/environments/environment.ts`.  

---

## 🔑 Usage Flow  
1. **Patient** → Upload encrypted records to Storj.  
2. **Doctor** → Access records, add prescriptions.  
3. **Researcher** → Query anonymized data.  
4. **Blockchain** → Enforces access permissions.  

---

## 📂 Project Structure  
```
MediCrypt/
│── blockchain/        # Solidity smart contracts
│── frontend/          # Angular app
│── storage/           # Storj integration scripts
│── docs/              # Documentation & reports
│── README.md          # Project instructions
```  

---

## 🧪 Testing  

Smart contract tests:  
```bash
cd blockchain
truffle test
```  

Frontend tests:  
```bash
cd frontend
ng test
```  

---

## 📖 Academic Context  
This project is developed as part of an **MSc dissertation in Network and Information Security (NIS)**, focusing on **blockchain-powered, privacy-preserving healthcare data management using Angular, Ethereum, and Storj**.  

---

## 📜 License  
This project is licensed under the **MIT License**.  
