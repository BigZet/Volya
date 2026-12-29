// Distinct colour tracts of the blue-and-yellow macaw. All markings are
// evaluated on undeformed skin, on the coat as well as the individual down.
export const blueMacaw=String.raw`
    vec3 local17=birdLocal;
    float z17=local17.z,y17=local17.y,x17=abs(local17.x);
    float grain17=sin(local17.x*886.+z17*761.)*cos(y17*754.-z17*336.);
    float s17=max(raw.r,max(raw.b,raw.g));
    float white17=min(raw.r,min(raw.b,raw.g));
    float g17=clamp((s17+.013)*1.34,.035,1.5);
    float feet17=(1.-smoothstep(.061,.11,y17))*(1.-smoothstep(.079,.136,z17));
    feet17*=1.-smoothstep(.008,.044,raw.r-max(raw.g*1.34,raw.b*1.61));
    // The white facial disc broadens below the eye. Sparse feather rows
    // follow the cheek rather than wrapping around the side of the beak.
    vec2 face17=vec2(z17+.1588,y17-.5426)*1000.;
    vec2 mask17=(face17+vec2(-3.3,25.9))/vec2(55.8,39.6);
    float edge17=pow(abs(mask17.x),2.52)+pow(abs(mask17.y),2.42)+grain17*.038;
    float cheeks17=(1.-smoothstep(.778,1.077,edge17))*smoothstep(.020,.033,x17);
    cheeks17*=.968+.032*smoothstep(.04,.18,white17);
    cheeks17=max(cheeks17,(1.-smoothstep(.045,.063,length(vec2((z17+.163)*.89,y17-.538))))*
       smoothstep(.026,.04,x17)*smoothstep(.085,.24,white17));
    float bill17=(1.-smoothstep(-.204,-.184,z17))*(1.-smoothstep(.535,.553,y17));
    bill17*=1.-smoothstep(.035,.211,raw.r-raw.g*1.65);
    bill17=max(bill17, (1.-smoothstep(-.208,-.192,z17))*(1.-smoothstep(.532,.546,y17)));
    // Follow the edge of the folded manus over the breast, including the
    // shoulder patch. A slight feather-length variation keeps its rim soft.
    float upper17=smoothstep(.348,.431,y17);
    float band17=x17+.034*smoothstep(-.097,.054,z17);
    float rim17=.065+.074*(1.-smoothstep(.115,.254,y17))+.021*upper17;
    rim17+=.005*sin(y17*73.+z17*65.)+.002*grain17;
    float wing17=smoothstep(rim17-.008,rim17+.005,band17)*(1.-smoothstep(.402,.442,y17));
    wing17=max(wing17,smoothstep(.213,.246,z17+.368*y17+.056*x17));
    float painted17=smoothstep(.007,.076,max(raw.b-.55*raw.r,raw.g-.146*raw.r));
    wing17=max(wing17,painted17*smoothstep(.086,.128,y17)*(1.-smoothstep(.41,.47,y17)));
    wing17=max(wing17,painted17*smoothstep(.026,.092,z17));
    float tail17=smoothstep(.132,.222,z17);
    float nape17=smoothstep(-.098,-.085,z17-1.012*(.496-y17));
    nape17=max(nape17,smoothstep(.535,.554,y17));
    nape17=max(nape17,smoothstep(-.052,.028,z17)*smoothstep(.312,.431,y17));
    // The folded wing clears the lower flank first. Expose a distinct
    // golden patch beneath the moving rim instead of cross-fading the
    // entire side to grey midway through a gesture.
    float span17=mix(molt.x,molt.y,smoothstep(-.046,.046,local17.x));
    float sweep17=.168+.413*smoothstep(.09,.351,y17)+.239*smoothstep(.01,.267,z17)+grain17*.021;
    float hide17=smoothstep(sweep17-.071,sweep17+.057,span17);
    float blue17=smoothstep(.268,.729,max(max(nape17,wing17*(1.-hide17)),tail17)+.016*grain17);
    float green17=smoothstep(.54,.569,y17)*(1.-smoothstep(-.191,-.092,z17+.006*grain17+.21*x17-.258*(y17-.554)));
    float cyan17=clamp(.163+.417*smoothstep(.104,.357,y17)-.354*tail17+.148*nape17+.075*grain17,0.,1.);
    vec3 azure17=mix(vec3(.0038,.046,.169),vec3(.006,.289,.592),cyan17);
    azure17=mix(azure17,vec3(.022,.271,.063),green17);
    float ink17=smoothstep(.533,.553,y17)*(1.-smoothstep(-.203,-.142,z17+.004*grain17+.18*x17));
    azure17=mix(azure17,vec3(.012,.139,.028),ink17*.81);
    vec3 gold17=mix(vec3(.919,.362,.006),vec3(1.074,.653,.032),clamp(.464+grain17*.07-y17*.67+z17*.74,0.,1.));
    vec3 plum17=mix(gold17,azure17,blue17)*(g17+.096*smoothstep(.12,.36,s17));
    float bib17=1.-smoothstep(.089,.104,length(vec2((z17+.187)*.96,(y17-.497)*1.092))+x17*.364+.002*grain17);
    bib17*=1.-smoothstep(.487,.506,y17);
    vec3 black17=vec3(.018,.024,.028)*(.37+1.64*g17);
    plum17=mix(plum17,black17,bib17);
    plum17=mix(plum17,vec3(.026,.029,.03)*(.493+g17),smoothstep(.524,.537,y17)*(1.-smoothstep(.54,.548,y17))*(1.-smoothstep(-.201,-.184,z17)));
    if(cheeks17>.005){
       float sweep=face17.x,height=face17.y;
       vec3 pale17=mix(vec3(.862,.785,.696),raw*vec3(1.,.992,.989),.245*smoothstep(.12,.27,white17));
       float furrow=sin(1.69*length(face17+vec2(0.,4.3))+.784*sin(sweep*.416)+.449*grain17);
       float detail=1.-smoothstep(1.1,3.8,abs(fwidth(height)));
       pale17*=.967+detail*(.036*grain17+.051*furrow)-.029*max(0.,-.061*height);
       plum17=mix(plum17,pale17,cheeks17);
    }
    float throatEdge17=(1.-smoothstep(-.199,-.166,z17))*(1.-smoothstep(.504,.529,y17))*smoothstep(.434,.473,y17);
    float shaded17=1.-smoothstep(.043,.079,white17);
    bill17=max(bill17,throatEdge17*shaded17);
    float edgeCere17=z17+.195+.785*(y17-.52)+.001*grain17;
    bill17=max(bill17,(1.-smoothstep(-.004,.003,edgeCere17))*smoothstep(.428,.465,y17)*(1.-smoothstep(.532,.542,y17)));
    bill17=max(bill17,(1.-smoothstep(-.189,-.163,z17))*(1.-smoothstep(.47,.494,y17))*smoothstep(.43,.468,y17));
    float shade17=clamp(.19+smoothstep(.034,.721,raw.r)*.81,0.,1.);
    vec3 beak17=mix(vec3(.012,.014,.017),vec3(.079,.081,.079),shade17);
    float sheen17=smoothstep(.441,.511,y17)*smoothstep(.007,.022,x17);
    beak17*=.892+.243*sheen17+.039*grain17;
    plum17=mix(plum17,beak17,bill17);
    plum17=mix(plum17,raw,feet17);
    diffuseColor.rgb=plum17;
`
export function downAzure(fiber,molt){
 const m=fiber.material
 m.customProgramCacheKey=()=> 'macaw-filaments-18'
 m.onBeforeCompile=s=>{
   s.uniforms.molt=molt
   s.vertexShader='varying vec3 birdLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n birdLocal=position;')
   s.fragmentShader='varying vec3 birdLocal;uniform vec2 molt;\n'+s.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\nvec3 raw=diffuseColor.rgb;\n'+blueMacaw)
 }
}
