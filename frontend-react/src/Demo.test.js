import { applyDemoAction, journey } from "./Demo";
test("simulates isolated consent and ordered grant, verify, revoke, denied verification",()=>{
  let s={grants:{},events:[],sequence:0};
  s=applyDemoAction(s,"grant","d1",7,1000);
  s=applyDemoAction(s,"grant","d2",7,2000);
  s=applyDemoAction(s,"verify","d1",7,3000);
  expect(s.events[0].granted).toBe(true);
  s=applyDemoAction(s,"revoke","d1",7,4000);
  s=applyDemoAction(s,"verify","d1",7,5000);
  expect(s.events[0].granted).toBe(false);
  expect(s.grants.d2).toBeGreaterThan(5000);
  expect(journey(s.events,"d1")).toBe(4);
  expect(journey(s.events,"d2")).toBe(1);
});
test("expired consent is denied",()=>{
 let s=applyDemoAction({grants:{},events:[],sequence:0},"grant","d1",1,0);
 s=applyDemoAction(s,"verify","d1",1,86400000);
 expect(s.events[0].granted).toBe(false);
});
