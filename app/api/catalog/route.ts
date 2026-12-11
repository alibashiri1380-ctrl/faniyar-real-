import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
export async function GET(){const [cities,services]=await Promise.all([prisma.city.findMany({where:{isActive:true},select:{id:true,name:true,province:true},orderBy:[{province:'asc'},{name:'asc'}]}),prisma.service.findMany({where:{isActive:true},select:{id:true,name:true,pricingMode:true,fixedPriceToman:true,category:{select:{name:true}}},orderBy:{name:'asc'}})]);return NextResponse.json({cities,services:services.map(s=>({...s,fixedPriceToman:s.fixedPriceToman?.toString()??null}))});}
