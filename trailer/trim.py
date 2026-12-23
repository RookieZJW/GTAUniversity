"""Limit the AAC track edit to the video duration, omitting encoder tail padding."""
from pathlib import Path
from struct import unpack_from,pack_into
import sys

def align(target):
    data=bytearray(target.read_bytes())
    def boxes(start,end):
        while start+8<=end:
            length,kind=unpack_from('>I4s',data,start)
            assert 8<=length<=end-start
            yield kind,start+8,start+length
            start+=length
    def child(region,name):
        return next((i,j) for k,i,j in boxes(*region) if k==name)
    moov=child((0,len(data)),b'moov')
    header=child(moov,b'mvhd')[0]
    scale,old=unpack_from('>II',data,header+12)
    expected=30*scale
    if old==expected:return
    assert data[header]==0 and expected<old<=expected+scale*.025
    changes=[header+16]
    for kind,start,end in boxes(*moov):
        if kind!=b'trak':continue
        track=(start,end)
        handler=child(child(track,b'mdia'),b'hdlr')[0]
        if data[handler+8:handler+12]!=b'soun':continue
        head=child(track,b'tkhd')[0]
        edit=child(child(track,b'edts'),b'elst')[0]
        assert data[head]==data[edit]==0 and unpack_from('>I',data,edit+4)[0]==1
        changes.extend([head+20,edit+8])
    assert len(changes)==3
    for offset in changes:
        assert unpack_from('>I',data,offset)[0]==old
        pack_into('>I',data,offset,expected)
    # Keep all encoded frames and AAC priming information unchanged.
    target.write_bytes(data)
if __name__=='__main__':
    align(Path(sys.argv[1]))

