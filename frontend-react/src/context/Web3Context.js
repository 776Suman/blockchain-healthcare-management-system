import { createContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import contractABI from "../artifacts/contracts/PatientConsent.sol/PatientConsent.json";

export const Web3Context = createContext();

const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS;

export const Web3Provider = ({ children }) => {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);

  useEffect(() => {
    const init = async () => {
      if (window.ethereum && CONTRACT_ADDRESS) {
        const web3Provider = new ethers.BrowserProvider(window.ethereum);
        await window.ethereum.request({ method: "eth_requestAccounts" });

        const signer = await web3Provider.getSigner();
        const address = await signer.getAddress();

        const contractInstance = new ethers.Contract(
          CONTRACT_ADDRESS,
          contractABI.abi,
          signer
        );

        setProvider(web3Provider);
        setSigner(signer);
        setContract(contractInstance);
        setAccount(address);
      }
    };

    init();
  }, []);

  return (
    <Web3Context.Provider value={{ provider, signer, contract, account }}>
      {children}
    </Web3Context.Provider>
  );
};
