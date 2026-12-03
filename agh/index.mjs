const text = { type: 'string' };
const strings = { type: 'array', items: text };
const timestamp = { type: 'integer', minimum: 0, maximum: 8640000000000000 };
const note = {
  type: 'object', additionalProperties: false, required: ['id','body'],
  properties: { id: {type:'string',minLength:1}, title:text, body:text, tags:strings,
    category:text, favorite:{type:'boolean'}, createdAt:timestamp, updatedAt:timestamp,
    url:{anyOf:[{type:'null'},{type:'string',pattern:'^[Hh][Tt][Tt][Pp][Ss]?://'}]} }
};
const snapshot = { type:'object', additionalProperties:false, required:['notes','categories'],
  properties:{ notes:{type:'array',items:note}, categories:strings } };
const revision = {type:'integer',minimum:0};
const record = {type:'object',required:['revision','data'],additionalProperties:false,properties:{revision,data:snapshot}};
const empty = () => ({revision:0,data:{notes:[],categories:[]}});
export const clipnote = {
  apply(ctx) {
    const common = {scope:'profile',timeoutMs:5000,maxResultBytes:1048576};
    ctx.services.register({...common,name:'clipnote.read',kind:'query',
      inputSchema:{type:'object',additionalProperties:false,properties:{}},outputSchema:record,
      handler:async (_,context)=>context.store.get('notes') ?? empty()});
    ctx.services.register({...common,name:'clipnote.write',kind:'effect',inputSchema:record,
      outputSchema:{type:'object',properties:{revision},required:['revision']},
      effectPolicy:{isDestructive:true,isOpenWorld:false,replay:'never',requiresApproval:'never',approvalScopes:[]},
      async handler(input,context){
        return context.store.transaction(()=>{
          context.signal.throwIfAborted();
          const current=context.store.get('notes') ?? empty();
          if(current.revision!==input.revision) throw Error('Notes changed. Reload before saving.');
          const next={revision:current.revision+1,data:input.data};
          if(Buffer.byteLength(JSON.stringify(next))>1000000) throw Error('Notes exceed storage limit.');
          context.store.set('notes',next);
          return {revision:next.revision};
        });
      }});
  }
};
