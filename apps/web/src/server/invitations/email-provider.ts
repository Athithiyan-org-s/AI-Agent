export type InvitationEmail={to:string;workspaceName:string;role:string;acceptUrl:string;expiresAt:string};
export type DeliveryResult={status:'sent'|'not_configured';provider:string};
export interface InvitationEmailProvider{send(input:InvitationEmail):Promise<DeliveryResult>}
class NoopInvitationProvider implements InvitationEmailProvider{async send(){return{status:'not_configured' as const,provider:'none'}}}
class ResendInvitationProvider implements InvitationEmailProvider{
 constructor(private apiKey:string,private from:string){}
 async send(input:InvitationEmail){
  const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
  const html='<p>You have been invited to join <strong>'+esc(input.workspaceName)+'</strong> as '+esc(input.role)+'.</p><p><a href="'+esc(input.acceptUrl)+'">Accept invitation</a></p><p>This link expires '+esc(new Date(input.expiresAt).toUTCString())+'.</p>';
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+this.apiKey,'Content-Type':'application/json'},body:JSON.stringify({from:this.from,to:[input.to],subject:'Invitation to '+input.workspaceName,html})});
  if(!response.ok)throw new Error('Invitation email provider rejected the request');
  return{status:'sent' as const,provider:'resend'};
 }
}
export function invitationEmailProvider():InvitationEmailProvider{const key=process.env.RESEND_API_KEY,from=process.env.INVITATION_FROM_EMAIL;return key&&from?new ResendInvitationProvider(key,from):new NoopInvitationProvider()}
export async function deliverInvitation(input:InvitationEmail){return invitationEmailProvider().send(input)}
