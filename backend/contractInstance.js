const Web3 = require("web3");
const path = require("path");
const fs = require("fs");

// Correctly resolve path to ABI JSON file
const abiPath = path.resolve(
  __dirname,
  "../blockchain/build/contracts/AccessControl.json"
);
const ContractABI = JSON.parse(fs.readFileSync(abiPath, "utf8"));

// Your deployed contract address
const contractAddress = "0x8A791620dd6260079BF849Dc5567aDC3F2FdC318";

// Initialize web3 provider
const web3 = new Web3("http://localhost:8545");

// Create contract instance with ABI and address
const contract = new web3.eth.Contract(ContractABI.abi, contractAddress);

module.exports = contract;
