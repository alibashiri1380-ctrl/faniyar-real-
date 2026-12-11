import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
export async function GET(){const u=await currentUser();if(!u)return NextResponse.json({error:'ورود لازم است.'},{status:401});return NextResponse.json({id:u.id,phone:u.phone,role:u.role,fullName:u.fullName,technician:u.technician?{status:u.technician.status,specialtySummary:u.technician.specialtySummary}:null});}
