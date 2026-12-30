// Distinct colour tracts of the blue-and-yellow macaw. All markings are
// evaluated on undeformed skin, on the coat as well as the individual down.
export const blueMacaw=String.raw`
    vec3 local17=birdLocal;
    float z17=local17.z,y17=local17.y,x17=abs(local17.x);
    float field17=dot(local17,vec3(267.,-411.,395.));
    float stem17=dot(local17,vec3(512.,179.,-156.));
    float grain17=.42*sin(stem17+2.04*sin(.33*field17))+.23*cos(field17+.68*sin(.54*stem17));
    grain17*=1.-smoothstep(.41,2.52,fwidth(stem17));
    float s17=max(raw.r,max(raw.b,raw.g));
    float white17=min(raw.r,min(raw.b,raw.g));
    float g17=clamp((s17+.013)*1.34,.035,1.5);
    float feet17=(1.-smoothstep(.061,.11,y17))*(1.-smoothstep(.079,.136,z17));
    feet17*=1.-smoothstep(.008,.044,raw.r-max(raw.g*1.34,raw.b*1.61));
    // The white facial disc broadens below the eye. Sparse feather rows
    // follow the cheek rather than wrapping around the side of the beak.
    vec2 face17=vec2(z17+.1588,y17-.5426)*1000.;
    vec2 mask17=(face17+vec2(-.43,28.5))/vec2(42.4,42.68);
    mask17.x+=.112*smoothstep(-28.,1.,face17.y)*smoothstep(4.,37.,face17.x);
    float edge17=pow(abs(mask17.x),2.52)+pow(abs(mask17.y),2.42)+grain17*.038;
    float cheeks17=(1.-smoothstep(.844,1.067,edge17))*smoothstep(.019,.028,x17);
    cheeks17*=.968+.032*smoothstep(.04,.18,white17);
    cheeks17=max(cheeks17,(1.-smoothstep(.041,.056,length(vec2((z17+.163)*.981,y17-.538))))*
       smoothstep(.026,.04,x17)*smoothstep(.085,.24,white17));
    float bill17=(1.-smoothstep(-.204,-.184,z17))*(1.-smoothstep(.535,.553,y17));
    bill17*=1.-smoothstep(.035,.211,raw.r-raw.g*1.65);
    bill17=max(bill17, (1.-smoothstep(-.208,-.192,z17))*(1.-smoothstep(.532,.546,y17)));
    // The saddle extends from the collar to the rump. Its edge only
    // follows the feather tract, never the pose of the flight feathers.
    float back17=.805*(z17-.006)-.593*(y17-.310);
    float ridge17=.593*(z17-.006)+.805*(y17-.310);
    float border17=.021+.068*(1.-smoothstep(-.194,-.026,back17))
      -.033*smoothstep(.061,.228,back17)
      +(.0031*sin(179.*back17+73.*ridge17)+.0023*grain17)*(.544+.456*smoothstep(-.04,.034,back17));
    // The upper tail coverts wrap the outside of the thighs. Keep the
    // underside golden without exposing two yellow seams in a rear view.
    border17-=.079*smoothstep(-.003,.161,back17)*smoothstep(.032,.068,x17)*(1.-smoothstep(.197,.266,back17));
    #ifdef MACAW_QUILLS
    border17-=.026*smoothstep(.081,.128,back17)*(1.-smoothstep(.165,.202,back17))*smoothstep(.058,.083,x17);
    #endif
    float saddle17=smoothstep(border17-.0039,border17+.0044,ridge17);
    float tail17=smoothstep(.142,.259,back17)*smoothstep(-.051,-.017,ridge17);
    float nape17=smoothstep(-.098,-.085,z17-1.012*(.496-y17));
    nape17=max(nape17,smoothstep(.535,.554,y17));
    nape17=max(nape17,smoothstep(-.052,.028,z17)*smoothstep(.312,.431,y17));
    nape17*=smoothstep(.279,.387,y17);
    float blue17=smoothstep(.268,.729,max(max(nape17,saddle17),tail17)+.016*grain17);
    // The amber patch reaches up behind the white lower cheek. On the
    // side of the crown it gives way to short turquoise feathers.
    vec2 ear17=vec2(z17+.095,y17-.486);
    ear17.x-=.207*ear17.y;
    float lobe17=1.-smoothstep(.863,1.036,length(ear17/vec2(.042,.051))+.064*grain17);
    lobe17*=smoothstep(.028,.044,x17);
    blue17*=1.-lobe17;
    #ifdef MACAW_QUILLS
      blue17=mix(step(.51,blue17),blue17,smoothstep(.449,.508,y17));
    #endif
    float green17=smoothstep(.54,.569,y17)*(1.-smoothstep(-.191,-.092,z17+.006*grain17+.21*x17-.258*(y17-.554)));
    float cyan17=clamp(.163+.417*smoothstep(.104,.357,y17)-.354*tail17+.148*nape17+.075*grain17,0.,1.);
    vec3 azure17=mix(vec3(.0038,.046,.169),vec3(.006,.289,.592),cyan17);
    azure17=mix(azure17,vec3(.022,.271,.063),green17);
    azure17=mix(azure17,vec3(.0046,.087,.208)*(1.+.066*grain17),smoothstep(.146,.239,back17));
    float ink17=smoothstep(.533,.553,y17)*(1.-smoothstep(-.203,-.142,z17+.004*grain17+.18*x17));
    azure17=mix(azure17,vec3(.012,.139,.028),ink17*.81);
    vec3 gold17=mix(vec3(.919,.362,.006),vec3(1.074,.653,.032),clamp(.464+grain17*.07-y17*.67+z17*.74,0.,1.));
    gold17=mix(gold17,vec3(1.09,.446,.013),.716*lobe17);
    vec3 plum17=mix(gold17,azure17,blue17)*(g17+.096*smoothstep(.12,.36,s17));
    float bib17=1.-smoothstep(.091,.102,length(vec2((z17+.184)*.902,(y17-.494)*1.39))+x17*.263+.0043*grain17);
    bib17*=1.-smoothstep(.487,.506,y17);
    float beard17=(1.-smoothstep(1.62,2.182,edge17-.091*grain17))*
       (1.-smoothstep(.487,.507,y17))*smoothstep(.021,.036,x17);
    float line17=face17.x-37.1+.209*(face17.y+27.)+.65*grain17;
    float point17=1.-smoothstep(3.,11.,abs(line17));
    beard17=max(beard17,point17*smoothstep(.461,.479,y17)*(1.-smoothstep(.501,.514,y17)));
    bib17=max(bib17,beard17);
    vec3 black17=vec3(.009,.013,.017)*(.4+1.54*g17);
    plum17=mix(plum17,black17,bib17);
    plum17=mix(plum17,vec3(.026,.029,.03)*(.493+g17),smoothstep(.524,.537,y17)*(1.-smoothstep(.54,.548,y17))*(1.-smoothstep(-.201,-.184,z17)));
    if(cheeks17>.005){
       float sweep=face17.x,height=face17.y;
       vec3 pale17=mix(vec3(.836,.808,.763),raw*vec3(1.,.992,.989),.245*smoothstep(.12,.27,white17));
       float furrow=sin(1.49*length(face17+vec2(0.,4.3))+.784*sin(sweep*.416)+.449*grain17);
       float ridge=sin(1.468*height+.91*sweep+.742*sin(.582*sweep)+.927*grain17);
       float detail=1.-smoothstep(1.1,3.8,abs(fwidth(height)));
       pale17*=.953+detail*(.043*grain17+.07*furrow+.062*ridge*smoothstep(23.,44.,-height))-.029*max(0.,-.061*height);
       plum17=mix(plum17,pale17,cheeks17);
    }
    float throatEdge17=(1.-smoothstep(-.199,-.166,z17))*(1.-smoothstep(.504,.529,y17))*smoothstep(.434,.473,y17);
    float shaded17=1.-smoothstep(.043,.079,white17);
    bill17=max(bill17,throatEdge17*shaded17);
    float edgeCere17=z17+.195+.785*(y17-.52)+.001*grain17;
    bill17=max(bill17,(1.-smoothstep(-.001,.005,edgeCere17))*smoothstep(.428,.465,y17)*(1.-smoothstep(.532,.542,y17)));
    bill17=max(bill17,(1.-smoothstep(-.189,-.163,z17))*(1.-smoothstep(.47,.494,y17))*smoothstep(.43,.468,y17));
    float joint17=x17-.031+.51*(-z17-.177);
    bill17=max(bill17,(1.-smoothstep(-.003,.001,joint17))*smoothstep(.468,.492,y17)*(1.-smoothstep(.516,.527,y17))*(1.-smoothstep(-.171,-.162,z17)));
    // The dark upper plate connects to the hinge below the pale
    // cere, at a slant that follows the hard edge of the cheek.
    float tomium17=y17-.516+.996*(z17+.181);
    bill17=max(bill17,(1.-smoothstep(-.0016,.0019,tomium17))*
       (1.-smoothstep(-.181,-.176,z17))*smoothstep(.497,.503,y17)*(1.-smoothstep(.533,.539,y17)));
    float shade17=clamp(.19+smoothstep(.034,.721,raw.r)*.81,0.,1.);
    vec3 beak17=mix(vec3(.011,.015,.022),vec3(.051,.062,.074),shade17);
    float sheen17=smoothstep(.441,.511,y17)*smoothstep(.007,.022,x17);
    beak17*=.892+.243*sheen17+.039*grain17;
    plum17=mix(plum17,beak17,bill17);
    plum17=mix(plum17,raw,feet17);
    diffuseColor.rgb=plum17;
`

// Short blue upper tail coverts blend into the new scarlet mantle.
export const scarletMantle=String.raw`
    // Avoid baked-in orange highlights on the red ear coverts.
    float ear26=smoothstep(.418,.471,birdLocal.y)*(1.-smoothstep(.548,.574,birdLocal.y));
    ear26*=smoothstep(-.142,-.114,birdLocal.z)*(1.-smoothstep(-.076,-.023,birdLocal.z));
    ear26*=smoothstep(.075,.266,raw.r-1.6*max(raw.g,raw.b));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.894,.644,.714),ear26);
    float shaft26=.805*(birdLocal.z-.006)-.593*(birdLocal.y-.310);
    float top26=.593*(birdLocal.z-.006)+.805*(birdLocal.y-.310);
    float jitter26=.003*sin(birdLocal.x*414.+197.*shaft26)+.0023*cos(birdLocal.y*713.);
    float edge26=.168+abs(birdLocal.x)*.58+jitter26;
    edge26=mix(edge26,.266-.212*abs(birdLocal.x)+jitter26,
      smoothstep(.018,.049,top26)*(1.-smoothstep(.043,.074,abs(birdLocal.x))));
    float band26=top26+.129*(shaft26-.213)+jitter26;
    float amount26=smoothstep(edge26-.004,edge26+.006,shaft26)*smoothstep(-.009,.005,band26);
    vec3 dye26=mix(vec3(.017,.168,.466),vec3(.007,.062,.238),smoothstep(.163,.308,shaft26));
    float value26=.243+.824*max(raw.r,max(raw.g,raw.b));
    diffuseColor.rgb=mix(diffuseColor.rgb,dye26*value26,amount26);
`
export function downTint(fiber,skin){
 const m=fiber.material
 m.customProgramCacheKey=()=>skin?'scarlet-contours':'ararauna-contours'
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 birdLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n birdLocal=mix(position,shaftBase.xyz,smoothstep(-.132,-.04,shaftBase.z)*(1.-smoothstep(.392,.462,shaftBase.y))*(.36+.64*smoothstep(-.047,.062,shaftBase.z)));')
   s.fragmentShader='#define MACAW_QUILLS\nvarying vec3 birdLocal;\n'+s.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\nvec3 raw=diffuseColor.rgb;\n'+(skin?'diffuseColor.rgb*=mix(vec3(.751,.735,.762),vec3(1.),smoothstep(.329,.457,birdLocal.y));\n'+scarletMantle:blueMacaw))
 }
}
