import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./api", () => ({ api: jest.fn(() => Promise.resolve({ chainId: 31337, abi: [], address: "0x0000000000000000000000000000000000000001" })) }));

test("shows consent controls and requires a connected wallet", async () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Consent manager" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /grant consent/i })).toBeDisabled();
  expect(await screen.findByText("API connected")).toBeInTheDocument();
});
