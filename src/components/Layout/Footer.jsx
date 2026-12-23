import moment from 'moment';

export default function Footer() {
    const year = moment().format('YYYY');

    return (
        <footer className='w-100 p-2 m-0 footer d-flex flex-column'>
            <p className='text-center m-0'>FINANZA — {year} | COODIEN Govindarajen</p>
        </footer>
    );
}
